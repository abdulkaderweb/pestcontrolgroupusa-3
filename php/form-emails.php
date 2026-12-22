<?php
/*
 * WHO GETS WHICH FORM?  This is the only file to change.
 *
 * Order: 1) "pages"  2) "forms"  3) "default". The first match wins.
 * - More than one address: ['one@example.com', 'two@example.com']
 * - A page ending in /* also covers every page below it.
 *
 * No passwords here. The mail password lives in pcg-mail-secrets.php on the hosting (see docs/GUIDE-BN.md).
 */
return [
    'default' => ['contact@pestcontrolgroupusa.com'],

    'forms' => [
        'contact' => ['contact@pestcontrolgroupusa.com'],
        // 'quote' => ['quotes@example.com'],
    ],

    'pages' => [
        // '/massachusetts/*'       => ['ma-leads@example.com'],
        // '/massachusetts/boston/' => ['boston@example.com', 'office@example.com'],
    ],
];
