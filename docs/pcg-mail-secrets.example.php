<?php
/*
 * Copy this file to the hosting as  pcg-mail-secrets.php,  ONE FOLDER ABOVE public_html, and fill it in there.
 * Never put the real file on GitHub.
 */
return [
    'host'     => 'smtp.hostinger.com',
    'port'     => 465,              // 465 = SSL, 587 = TLS
    'username' => 'contact@pestcontrolgroupusa.com',
    'password' => 'PUT-THE-MAILBOX-PASSWORD-HERE',
    'from'     => 'contact@pestcontrolgroupusa.com',   // must be the same mailbox or the same domain
    // 'send_all_to' => 'me@example.com',            // testing only: every form goes here; remove it when the site is live
];
