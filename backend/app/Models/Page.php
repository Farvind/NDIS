<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Page extends Model
{
    protected $fillable = [
        'title',
        'slug',
        'status',
        'is_home',
        'content',
        'nav_order',
    ];

    protected $casts = [
        'content' => 'array',
        'is_home' => 'boolean',
        'nav_order' => 'integer',
    ];

    public function makeHome(): void
    {
        static::query()
            ->where('id', '!=', $this->id)
            ->where('is_home', true)
            ->update(['is_home' => false]);

        $this->update(['is_home' => true]);
    }

}
