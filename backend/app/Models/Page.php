<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Page extends Model
{
    protected $fillable = [
        'title',
        'slug',
        'status',
        'is_home',
        'content',
        'nav_order',
        'parent_id',
    ];

    protected $casts = [
        'content' => 'array',
        'is_home' => 'boolean',
        'nav_order' => 'integer',
        'parent_id' => 'integer',
    ];

    public function parent(): BelongsTo
    {
        return $this->belongsTo(Page::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(Page::class, 'parent_id');
    }

    /**
     * Every id nested under this page, any number of levels deep.
     * Used to stop a page being re-parented under its own descendant,
     * which would otherwise create a loop.
     */
    public function descendantIds(): array
    {
        $ids = [];
        $queue = [$this->id];

        while ($queue) {
            $childIds = static::query()
                ->whereIn('parent_id', $queue)
                ->pluck('id')
                ->all();

            $ids = array_merge($ids, $childIds);
            $queue = $childIds;
        }

        return $ids;
    }

    public function makeHome(): void
    {
        static::query()
            ->where('id', '!=', $this->id)
            ->where('is_home', true)
            ->update(['is_home' => false]);

        // The homepage always sits at the root of the nav, so it
        // can't be nested under another page.
        $this->update(['is_home' => true, 'parent_id' => null]);
    }

}
