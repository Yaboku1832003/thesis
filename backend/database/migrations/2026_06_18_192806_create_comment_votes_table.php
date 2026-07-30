<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('comment_votes', function (Blueprint $table) {
            $table->id();

            // 1. Who is voting?
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();

            // 2. Which comment are they voting on?
            $table->foreignId('comment_id')->constrained()->cascadeOnDelete();

            // 3. Is it an upvote or downvote?
            $table->enum('type', ['up', 'down']);

            $table->timestamps();

            // 4. THE GOLDEN RULE: A user can only vote ONCE per comment
            $table->unique(['user_id', 'comment_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('comment_votes');
    }
};
