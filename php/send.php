<?php
/* Receives every form on the site, checks it, and emails it. No database. Recipients: form-emails.php */
declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;

ini_set('display_errors', '0');
require __DIR__ . '/lib/PHPMailer/Exception.php';
require __DIR__ . '/lib/PHPMailer/PHPMailer.php';
require __DIR__ . '/lib/PHPMailer/SMTP.php';

const OK_TEXT = 'Thanks — your message is on its way. A specialist will follow up shortly.';
const FAIL_TEXT = 'Something went wrong and your message could not be sent. Please try again or call us directly.';

$wantsJson = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');

/** Answer as JSON for the site script, or as a small page when JavaScript is off. */
function answer(int $code, bool $ok, string $message, array $errors = []): never
{
    global $wantsJson;
    http_response_code($code);
    header('Cache-Control: no-store');
    header('X-Robots-Tag: noindex');
    if ($wantsJson) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'message' => $message, 'errors' => (object) $errors], JSON_UNESCAPED_UNICODE);
    } else {
        header('Content-Type: text/html; charset=utf-8');
        $list = implode('', array_map(fn($e) => '<li>' . htmlspecialchars($e) . '</li>', $errors));
        echo '<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' . ($ok ? 'Message sent' : 'Message not sent') . '</title><body style="font:18px/1.6 system-ui,sans-serif;max-width:34rem;margin:15vh auto;padding:0 1.5rem"><h1>' . ($ok ? 'Message sent' : 'Message not sent') . '</h1><p>' . htmlspecialchars($message) . '</p><ul>' . $list . '</ul><p><a href="/contact-us/">Back to the contact page</a> · <a href="tel:+18882172466">Call (888) 217-2466</a></p></body></html>';
    }
    exit;
}

function field(string $name, int $max): string
{
    $v = $_POST[$name] ?? '';
    if (!is_string($v)) return '';
    $v = mb_scrub_safe($v);
    $v = trim(preg_replace($name === 'message' ? '/[^\P{C}\n\t]+/u' : '/\p{C}+/u', ' ', str_replace("\r\n", "\n", $v)) ?? '');
    return function_exists('mb_substr') ? mb_substr($v, 0, $max) : substr($v, 0, $max);
}
function mb_scrub_safe(string $v): string
{
    return function_exists('mb_scrub') ? mb_scrub($v, 'UTF-8') : (preg_match('//u', $v) ? $v : preg_replace('/[^\x20-\x7E\n]/', '', $v));
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    answer(405, false, 'Please use the form on our contact page.');
}

/* ---- spam checks ---- */
$host = strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? ''));
$from = $_SERVER['HTTP_ORIGIN'] ?? $_SERVER['HTTP_REFERER'] ?? '';
if ($from !== '' && strtolower((string) parse_url($from, PHP_URL_HOST)) !== $host) answer(403, false, FAIL_TEXT);

// A filled hidden field, or a form sent within 3 seconds, is a robot. It is told "sent" so it does not try again.
$elapsed = field('elapsed', 10);
if (field('website', 200) !== '' || ($elapsed !== '' && (int) $elapsed < 3)) answer(200, true, OK_TEXT);

/* ---- validation (same rules as in the browser) ---- */
$d = ['name' => field('name', 100), 'phone' => field('phone', 30), 'email' => field('email', 150), 'zip' => field('zip', 10), 'pest' => field('pest', 150), 'message' => field('message', 4000)];
$errors = [];
if ($d['name'] === '') $errors['name'] = 'Please enter your name.';
if ($d['email'] === '') $errors['email'] = 'Please enter your email address.';
elseif (!filter_var($d['email'], FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Please enter a valid email address.';
if ($d['phone'] !== '' && strlen(preg_replace('/\D/', '', $d['phone'])) < 10) $errors['phone'] = 'Please enter a 10-digit phone number.';
if ($d['zip'] !== '' && !preg_match('/^\d{5}(-\d{4})?$/', $d['zip'])) $errors['zip'] = 'Please enter a 5-digit ZIP code.';
if ($d['message'] === '') $errors['message'] = 'Please tell us how we can help.';
elseif (preg_match_all('~https?://|www\.~i', $d['message']) > 2) $errors['message'] = 'Please remove the links from your message.';
if ($errors) answer(422, false, 'Please check the highlighted fields.', $errors);

// At most 5 messages in 15 minutes from one visitor. Only a scrambled form of the IP address is kept.
$ip = $_SERVER['REMOTE_ADDR'] ?? '';
$rateFile = sys_get_temp_dir() . '/pcg-form-' . hash('sha256', $ip . __DIR__);
if ($h = @fopen($rateFile, 'c+')) {
    flock($h, LOCK_EX);
    $times = array_filter(array_map('intval', explode(',', (string) stream_get_contents($h))), fn($t) => $t > time() - 900);
    $tooMany = count($times) >= 5;
    if (!$tooMany) $times[] = time();
    ftruncate($h, 0); rewind($h); fwrite($h, implode(',', $times)); fclose($h);
    if ($tooMany) answer(429, false, 'You have sent several messages already. Please call us and we will help right away.');
}

/* ---- who receives it ---- */
$cfg = require __DIR__ . '/form-emails.php';
$form = preg_replace('/[^a-z0-9-]/', '', field('form', 40)) ?: 'contact';
$page = preg_match('~^/[a-z0-9/-]*$~', $p = field('page', 200)) ? $p : '/';
$to = $cfg['pages'][$page] ?? null;
if (!$to) {
    $best = 0;
    foreach ($cfg['pages'] as $rule => $list) {
        if (str_ends_with($rule, '/*') && str_starts_with($page, substr($rule, 0, -1)) && strlen($rule) > $best) { $to = $list; $best = strlen($rule); }
    }
}
$to = (array) ($to ?? $cfg['forms'][$form] ?? $cfg['default']);

/* ---- send ---- */
// One folder above public_html, so the password is never inside the website or on GitHub.
$root = rtrim($_SERVER['DOCUMENT_ROOT'] ?? dirname(__DIR__), '/\\');
$secretFile = getenv('PCG_MAIL_SECRETS') ?: dirname($root) . '/pcg-mail-secrets.php';
$smtp = is_file($secretFile) ? require $secretFile : null;
// Testing: with 'send_all_to' in the password file, every form goes only to that address.
if (!empty($smtp['send_all_to'])) $to = (array) $smtp['send_all_to'];

$rows = ['Name' => $d['name'], 'Phone' => $d['phone'], 'Email' => $d['email'], 'ZIP code' => $d['zip'], 'Pest issue' => $d['pest'], 'Message' => $d['message'], 'Page' => $page, 'Form' => $form, 'Time' => gmdate('Y-m-d H:i') . ' UTC'];
$text = '';
foreach ($rows as $k => $v) $text .= $k . ': ' . ($k === 'Message' ? "\n" : '') . ($v === '' ? '-' : $v) . "\n";

try {
    $m = new PHPMailer(true);
    $m->CharSet = PHPMailer::CHARSET_UTF8;
    $m->Timeout = 15;
    if ($smtp) {
        $m->isSMTP();
        $m->Host = $smtp['host'];
        $m->Port = (int) $smtp['port'];
        $m->SMTPAuth = ($smtp['username'] ?? '') !== '';
        $m->Username = $smtp['username'] ?? '';
        $m->Password = $smtp['password'] ?? '';
        $m->SMTPSecure = $smtp['port'] == 465 ? PHPMailer::ENCRYPTION_SMTPS : ($smtp['port'] == 587 ? PHPMailer::ENCRYPTION_STARTTLS : '');
        $m->setFrom($smtp['from'], 'Pest Control Group USA Website');
    } else {
        $m->isMail(); // works on most hosting, but SMTP is far less likely to land in spam
        $m->setFrom('no-reply@' . preg_replace('/^www\./', '', $host), 'Pest Control Group USA Website');
    }
    foreach ($to as $address) $m->addAddress($address);
    $m->addReplyTo($d['email'], $d['name']);
    $m->Subject = 'New website lead: ' . $d['name'] . ($d['zip'] !== '' ? ' (' . $d['zip'] . ')' : '');
    $m->Body = $text;
    $m->send();
} catch (Throwable $e) {
    // Never lose a lead: keep the message in a private folder next to the password file, outside the website.
    $dir = dirname($secretFile) . '/form-backup';
    if (is_dir($dir) || @mkdir($dir, 0700, true)) @file_put_contents($dir . '/unsent-' . gmdate('Y-m') . '.log', $text . 'Problem: ' . $e->getMessage() . "\n----\n", FILE_APPEND | LOCK_EX);
    error_log('Form email failed: ' . $e->getMessage());
    answer(500, false, FAIL_TEXT);
}
answer(200, true, OK_TEXT);
