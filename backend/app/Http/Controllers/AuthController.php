<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use App\Mail\VerifyRegistrationMail;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $request->validate([
            'name' => 'required|max:255',
            'email' => 'required|email|unique:users',
            'password' => [
                'required',
                'confirmed',
                Password::min(8)->mixedCase()->letters()->numbers()->symbols()
            ]
        ]);

        $otp = rand(100000, 999999);

        // Store entirely in temporary memory (Cache)
        Cache::put('register_' . $request->email, [
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'otp' => (string) $otp
        ], now()->addMinutes(10));

        try {
            Mail::to($request->email)->send(new VerifyRegistrationMail($otp));

            return response()->json([
                'message' => 'Registration successful. Please check your email for the OTP.'
            ], 201);

        } catch (\Exception $e) {
            Cache::forget('register_' . $request->email);
            return response()->json([
                'message' => 'Email Error: ' . $e->getMessage()
            ], 500);
        }
    }

    // 2. OTP VERIFICATION ENDPOINT (The ONLY place we insert into the Database)
    public function verifyOtp(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'otp' => 'required|string|size:6',
        ]);

        // Grab the pending user data from temporary memory
        $pendingUser = Cache::get('register_' . $request->email);

        // Reject if expired or wrong code
        if (!$pendingUser || $pendingUser['otp'] !== $request->otp) {
            return response()->json(['message' => 'Invalid or expired OTP'], 400);
        }

        // SUCCESS! This is the ONLY time we talk to the database.
        $user = User::create([
            'name' => $pendingUser['name'],
            'email' => $pendingUser['email'],
            'password' => $pendingUser['password'],
            'email_verified_at' => now(),
        ]);

        Cache::forget('register_' . $request->email);

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Email verified successfully!',
            'token' => $token,
            'user' => $user
        ], 200);
    }

    public function login(Request $request){
        $request->validate(
           [
            'email' => 'required|exists:users|email',
            'password' => 'required']
        );

        $user = User::where('email', $request->email)->first();

        if(!$user||!Hash::check($request->password, $user->password))
            {
                return response()->json([
                'message' => "user and password doesn't match"
                ], 401);
            }

        $token = $user->createToken($user->email);
        return [
            'user' => $user,
            'token' => $token->plainTextToken
        ];
    }

    public function logout(Request $request){
        $request->user()->tokens()->delete();
        return response()->json(['message' => 'Logged out successfully']);
    }
}
