<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class ContactFormSubmitted extends Mailable
{
    use Queueable, SerializesModels;

    /**
     * @param array{name: string, email: string, message: string} $submission
     */
    public function __construct(public array $submission)
    {
    }

    public function build()
    {
        return $this
            ->subject('New contact form submission from ' . $this->submission['name'])
            ->replyTo($this->submission['email'], $this->submission['name'])
            ->view('emails.contact-form');
    }
}
