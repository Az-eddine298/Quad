# Quad 2 · Local campus network

## Windows upgrade with your existing account

1. Press Ctrl+C in the old server window. Close the terminal and your Quad browser tabs.
2. Right-click Quad-2.zip, choose **Extraire tout**, and use a new folder such as Downloads/Quad-2. Leave the old folder untouched.
3. In the original **Quad** folder, copy **quad.db**. Paste the copy directly next to **Start.bat** in **Quad-2** before starting it. Do not copy the old app.py or static folder. If starting fresh, skip this step. If you already started Quad 2, stop it and move its new database to a separate safe folder before copying.
4. Double-click the new **Start.bat**. Keep the terminal open. Open http://127.0.0.1:8000 in Chrome. Press Ctrl+F5. Use **Log in** with your original credentials if prompted.
5. Check your profile, posts, and previous messages. Use Settings → Appearance and Language and region. Generate a one-time recovery code under Account and store it privately.

The first startup migrates the copied v1 database and saves quad.db.v1.bak beside it when populated. Existing accounts, sessions, IDs, messages, posts and interactions are retained. Old accounts have no known creation date, so the date is omitted. Stories still expire after 24 hours. Old likes become Like reactions. To roll back, stop the new server and launch the untouched original folder. New activity stays in the upgraded database. Keep both copies and the backup private.

## Running manually

Use Python 3.10+ with SQLite, no pip dependencies. From this folder run `py -3 app.py` on Windows or `python3 app.py` on Linux/macOS. Only one server can occupy port 8000. Use Ctrl+C to stop it. Always stop before copying databases.

## Explore

- Create a second account in a private window. The three original sample profiles are examples and cannot chat. Use Friends for requests and following. Open a name to view their profile.
- Home supports up to four photos per post, a PDF, sharing by reference, reactions and nested comments. Click the selected reaction again to remove it. Deleting a post removes its shares and comments. Deleting a comment removes its replies. Feed pages contain ten posts. Saved is private.
- Choose privacy defaults before publishing. Change an existing post audience with Edit. Profile details include bio, photos and academic information. Display names stay searchable. Private group content requires membership, including shared links. A block hides interactions and prevents direct contact. It does not remove either student from shared groups.
- Open your own story to see viewers. Create several stories individually. Group chat is linked to membership. New group members can see prior group chat. The group creator can assign roles. A moderator can remove ordinary members. Private groups require an invitation.
- Click Messages and choose a student or group. New messages use foreground polling about every 1.8 seconds. The active chat marks incoming messages read. Group read status means at least one other member opened the chat. Presence times out after about 25 seconds. Dates use local device time.
- Discover searches student names and universities, post text, groups and upcoming events. Department and year narrow student results. Category narrows groups. Events use local date and time. Choose a future date.
- Image inputs accept JPEG, PNG and WebP and convert to JPEG in the browser. Inputs up to 15 MB are resized to 1200 pixels. Each stored attachment including PDF must be at most 1.5 MB. PDF is the supported document type.
- Settings includes account recovery, password changes, alerts, language, appearance, privacy, active sessions and account deletion. Recovery requires a previously generated code, works once, and signs out existing sessions. Reports are stored in the local reports table for manual review by the database operator. There is no email service or moderation dashboard.
- Account deletion also removes owned groups and their group content. Backups remain separate and must be managed by the operator.

## Tests and limits

Run `py -3 test_quad.py` and `py -3 test_upgrade.py` in this folder. Both use temporary databases. Unix users can substitute python3. Frontend syntax and templates were checked with Node and a simulated document. Visual layout, actual mobile interaction, browser file pickers and Windows Python 3.15 still need hands-on verification.

This build is for local testing with fictional accounts. It binds to loopback and checks host and request headers. Do not expose it directly to the internet. Email ownership is unverified. Direct messages are access controlled, stored as plaintext and visible to the database operator. Images and PDFs have size and format checks, no malware scanning. Only open trusted attachments. Rate limits are process-local. The server still loads directory data and message history into memory and is intended for small demos. Before campus deployment, arrange institution sign-in, HTTPS, production hosting, durable throttling, moderation workflows, privacy review, file scanning, separate media storage, load testing and backups.
