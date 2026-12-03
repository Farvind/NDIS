<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Page;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class PageController extends Controller
{
    /**
     * Get all pages.
     */
    public function index()
    {
        return response()->json(
            Page::latest()->get()
        );
    }

    /**
     * Create a new page.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:pages,slug',
            'status' => 'nullable|in:draft,published',
            'content' => 'nullable|array',
            'nav_order' => 'nullable|integer|min:0',
            'parent_id' => 'nullable|integer|exists:pages,id',
        ]);

        $slug = $validated['slug'] ?? Str::slug($validated['title']);

        $page = Page::create([
            'title' => $validated['title'],
            'slug' => $slug,
            'status' => $validated['status'] ?? 'draft',
            'nav_order' => $validated['nav_order'] ?? null,
            'parent_id' => $validated['parent_id'] ?? null,
            'content' => $validated['content'] ?? [
                'sections' => [],
            ],
        ]);

        return response()->json($page, 201);
    }

    /**
     * Get one page.
     */
    public function show(Page $page)
    {
        return response()->json($page);
    }

    /**
     * Update a page.
     */
    public function update(Request $request, Page $page)
    {
        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'slug' => 'sometimes|string|max:255|unique:pages,slug,' . $page->id,
            'status' => 'sometimes|in:draft,published',
            'is_home' => 'sometimes|boolean',
            'content' => 'sometimes|array',
            'nav_order' => 'sometimes|nullable|integer|min:0',
            'parent_id' => [
                'sometimes',
                'nullable',
                'integer',
                'exists:pages,id',
                Rule::notIn(array_merge([$page->id], $page->descendantIds())),
            ],
        ]);

        if (! empty($validated['is_home'])) {
            $page->fill(collect($validated)->except('is_home')->all());
            $page->save();
            $page->makeHome();
        } else {
            $page->update($validated);
        }

        return response()->json($page->fresh());
    }

    public function setHome(Page $page)
    {
        $page->makeHome();

        return response()->json($page->fresh());
    }

    /**
     * Delete a page.
     */
    public function destroy(Page $page)
    {
        $page->delete();

        return response()->json([
            'message' => 'Page deleted successfully',
        ]);
    }
}