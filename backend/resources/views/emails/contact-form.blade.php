<!DOCTYPE html>
<html>
<body style="font-family: sans-serif; color: #0f172a; line-height: 1.5;">
    <h2 style="margin-bottom: 4px;">New contact form submission</h2>

    <p style="margin: 0 0 4px;"><strong>Name:</strong> {{ $submission['name'] }}</p>
    <p style="margin: 0 0 16px;"><strong>Email:</strong> {{ $submission['email'] }}</p>

    <p style="margin: 0 0 4px;"><strong>Message:</strong></p>
    <p style="white-space: pre-wrap;">{{ $submission['message'] }}</p>

    <hr style="margin: 24px 0; border: none; border-top: 1px solid #e2e8f0;">
    <p style="font-size: 12px; color: #64748b;">
        Reply directly to this email to respond to {{ $submission['name'] }} — the reply-to address is already set to theirs.
    </p>
</body>
</html>
