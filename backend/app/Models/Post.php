<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;
class Post extends Model
{
    use HasFactory;

    protected $fillable = ['user_id','title', 'body', 'description', 'main_file_path','thumbnail_path','status'];

    // 1. Tell Laravel to ALWAYS attach these custom fields to the JSON response
    protected $appends = ['is_liked', 'is_disliked', 'likes_count', 'dislikes_count'];
    // 2. Define the relationship to the reactions table
    public function reactions()
    {
        return $this->hasMany(Reaction::class);
    }

    // 3. Calculate if the CURRENT user liked this post
    public function getIsLikedAttribute()
    {
        // If nobody is logged in, return false
        if (!Auth::check()) return false;

        // Check the database to see if a 'like' reaction exists for this user and post
        return $this->reactions()
            ->where('user_id', Auth::id())
            ->where('type', 'like')
            ->exists();
    }

    // 4. Calculate if the CURRENT user disliked this post
    public function getIsDislikedAttribute()
    {
        if (!Auth::check()) return false;

        return $this->reactions()
            ->where('user_id', Auth::id())
            ->where('type', 'dislike')
            ->exists();
    }

    // 5. Count the total likes
    public function getLikesCountAttribute()
    {
        return $this->reactions()->where('type', 'like')->count();
    }

    // 6. Count the total dislikes
    public function getDislikesCountAttribute()
    {
        return $this->reactions()->where('type', 'dislike')->count();
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
    public function bookmarks()
    {
        return $this->hasMany(\App\Models\Bookmark::class);
    }
}
