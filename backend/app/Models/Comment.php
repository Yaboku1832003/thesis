<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Comment extends Model
{
    //
    protected $fillable = [
        'user_id',
        'post_id',
        'body'
    ];
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // 2. (Optional but highly recommended): Introduce the Comment to the Post
    public function post()
    {
        return $this->belongsTo(Post::class);
    }

    public function votes()
    {
        return $this->hasMany(CommentVote::class);
    }
}
