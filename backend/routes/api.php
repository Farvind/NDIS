<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\ContactFormController;
use App\Http\Controllers\Api\PageController;
use App\Http\Controllers\Api\PublicPageController;

Route::get('public/nav', [PublicPageController::class, 'nav']);
Route::get('public/home', [PublicPageController::class, 'home']);
Route::get('public/pages/{slug}', [PublicPageController::class, 'show']);

Route::post('public/contact-form', [ContactFormController::class, 'send'])
    ->middleware('throttle:5,1'); // 5 submissions per minute per IP

Route::post('pages/{page}/home', [PageController::class, 'setHome']);
Route::apiResource('pages', PageController::class);