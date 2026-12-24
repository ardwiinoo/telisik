/** Made-up headers on reserved example domains. */
export const EXAMPLE_HEADERS = `Return-Path: <promo@mailer.example.net>
Received: from relay.example.net (relay.example.net [198.51.100.7])
        by mx.example.org with ESMTPS; Thu, 24 Dec 2026 03:00:09 +0000
Received: from laptop (unknown [203.0.113.20])
        by relay.example.net with ESMTPA; Thu, 24 Dec 2026 03:00:02 +0000
Authentication-Results: mx.example.org;
        spf=softfail smtp.mailfrom=mailer.example.net;
        dkim=none;
        dmarc=fail header.from=bank.example.com
From: Example Bank <support@bank.example.com>
Reply-To: verify@secure-login.example.net
Subject: =?UTF-8?Q?Your_account_will_be_blocked_=E2=80=93_verify_now?=
Date: Thu, 24 Dec 2026 03:00:00 +0000
Message-ID: <1234@mailer.example.net>
To: you@example.org`;
