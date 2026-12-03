<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Page;

class PublicPageController extends Controller
{
    public function nav()
    {
        return response()->json(
            Page::query()
                ->where('status', 'published')
                ->orderBy('nav_order')
                ->orderBy('title')
                ->get(['id', 'title', 'slug', 'is_home', 'nav_order', 'parent_id'])
        );
    }

    public function home()
    {
        $page = Page::query()
            ->where('is_home', true)
            ->where('status', 'published')
            ->first();

        if (! $page) {
            return response()->json([
                'message' => 'No homepage is published yet.',
            ], 404);
        }

        return response()->json($page);
    }

    public function show(string $slug)
    {
        $page = Page::query()
            ->where('slug', $slug)
            ->where('status', 'published')
            ->first();

        if (! $page) {
            return response()->json([
                'message' => 'Page not found.',
            ], 404);
        }

        return response()->json($page);
    }
}
