<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, HasApiTokens;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'bio',
        'password',
        'role',
        'otp',
        'otp_expires_at',
        'profile_photo_path',
        'suspended_until'
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    //This use has these posts
    public function posts(){
        return $this->hasMany(Post::class);
    }

    /**
     * The comments this user has written
     */
    public function comments()
    {
        return $this->hasMany(Comment::class);
    }
    /**
     * The likes and dislikes this user has made
     */
    public function reactions()
    {
        return $this->hasMany(Reaction::class);
    }

    /**
     * The posts this user has saved
     */
    public function bookmarks()
    {
        return $this->hasMany(Bookmark::class);
    }
}
