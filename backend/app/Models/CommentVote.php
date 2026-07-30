<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CommentVote extends Model
{
    // Tell Laravel exactly which columns we are allowed to fill
    protected $fillable = ['user_id', 'comment_id', 'type'];
}
