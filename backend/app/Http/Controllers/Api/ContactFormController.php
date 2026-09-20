<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\ContactFormSubmitted;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

class ContactFormController extends Controller
{
    /**
     * Send a page's contact-form submission to the recipient
     * configured on that widget (Properties panel > Submit
     * Button > Send Submissions To).
     */
    public function send(Request $request)
    {
        $validated = $request->validate([
            'recipient_email' => 'required|email',
            'name' => 'required|string|max:255',
            'email' => 'required|email',
            'message' => 'required|string|max:5000',
        ]);

        Mail::to($validated['recipient_email'])
            ->send(new ContactFormSubmitted([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'message' => $validated['message'],
            ]));

        return response()->json([
            'message' => 'Message sent.',
        ]);
    }
}
