<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Redis;

class TrackClusterTraffic
{
    public function handle(Request $request, Closure $next)
    {
        // 1. THE WHITELIST: Only track these specific API routes for your thesis
        $trackedRoutes = [
            'api/analyticTraffic',
        ];

        if (!$request->is(...$trackedRoutes)) {
            return $next($request);
        }

        // 2. Start the stopwatch
        $start = microtime(true);
        $response = $next($request);
        $latency = round((microtime(true) - $start) * 1000);
        $statusCode = $response->getStatusCode();

        // 3. Force Linux to reveal the true bridge network IP
        $myIp = trim(shell_exec("hostname -i | awk '{print $1}'"));

        if (empty($myIp) || $myIp === '127.0.0.1') {
            $myIp = $_SERVER['SERVER_ADDR'] ?? gethostbyname(gethostname());
        }

        $serverName = 'Unknown';
        $containers = ['backend_1', 'backend_2', 'backend_3'];

        // 4. Cross-reference the true IP
        foreach ($containers as $container) {
            if ($myIp === gethostbyname($container)) {
                $serverName = $container;
                break;
            }
        }

        // 5. Push extended telemetry to Redis PER SERVER
        if ($serverName !== 'Unknown') {
            $timestamp = time(); // Current second for the graph
            $statusType = ($statusCode >= 200 && $statusCode < 400) ? 'success' : 'fail';

            // Global Totals (Per Server)
            Redis::hincrby('cluster_traffic_counts', $serverName, 1);
            Redis::hincrby('cluster_traffic_latency', $serverName, $latency);
            Redis::hincrby("cluster_traffic_{$statusType}", $serverName, 1);

            // Time-Series Graph Data (Per Server)
            Redis::hincrby("cluster_throughput_history_{$serverName}", $timestamp, 1);
            Redis::hincrby("cluster_latency_history_{$serverName}", $timestamp, $latency);
        }

        return $response;
    }
}
