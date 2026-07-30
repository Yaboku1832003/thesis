<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Redis;

class ClusterController extends Controller
{
    public function getStatus()
    {
        $containers = [
            'Server-1' => 'backend_1',
            'Server-2' => 'backend_2',
            'Server-3' => 'backend_3',
        ];

        $serverStatus = [];
        $activeCount = 0;

        // Ping Nginx port to check if container is alive
        foreach ($containers as $name => $host) {
            $socket = @fsockopen($host, 80, $errno, $errstr, 0.2);
            if ($socket) {
                $serverStatus[$name] = 'Online';
                $activeCount++;
                fclose($socket);
            } else {
                $serverStatus[$name] = 'Offline';
            }
        }
        ksort($serverStatus);

        // Fetch lifetime totals from Redis
        $trafficCounts = Redis::hgetall('cluster_traffic_counts');
        $latencyTotals = Redis::hgetall('cluster_traffic_latency');
        $successCounts = Redis::hgetall('cluster_traffic_success');
        $failCounts = Redis::hgetall('cluster_traffic_fail');

        $stats = [];
        $allTimestamps = [];
        $rawHistory = [];

        foreach ($containers as $name => $host) {
            $count = isset($trafficCounts[$host]) ? (int)$trafficCounts[$host] : 0;
            $totalLatency = isset($latencyTotals[$host]) ? (int)$latencyTotals[$host] : 0;
            $success = isset($successCounts[$host]) ? (int)$successCounts[$host] : 0;
            $fail = isset($failCounts[$host]) ? (int)$failCounts[$host] : 0;

            // --- NEW CALCULATIONS FOR THESIS ---
            $avgLatency = $count > 0 ? round($totalLatency / $count) : 0;
            $totalResponseTime = $totalLatency; // စုစုပေါင်း Latency ပမာဏသည် Total Response Time ပင် ဖြစ်ပါသည်။

            // Fetch time-series history for the graph & node throughput
            $rawHistory[$host]['throughput'] = Redis::hgetall("cluster_throughput_history_{$host}") ?: [];
            $rawHistory[$host]['latency'] = Redis::hgetall("cluster_latency_history_{$host}") ?: [];

            // Get the latest node throughput (req/s) from the history stream
            $throughputValues = array_values($rawHistory[$host]['throughput']);
            $nodeCurrentTp = !empty($throughputValues) ? (int)end($throughputValues) : 0;

            // Calculate duration: Duration = Requests / Throughput (Avoid division by zero)
            $durationSeconds = $nodeCurrentTp > 0 ? round($count / $nodeCurrentTp, 2) : 0.00;

            // Prepare node stats
            $stats[] = [
                'name' => $name,
                'status' => $serverStatus[$name],
                'requests' => $count,
                'success_rate' => $count > 0 ? round(($success / $count) * 100, 1) : 100,
                'fail_count' => $fail,
                'avgLatency' => $avgLatency,
                'total_response_time' => $totalResponseTime, // Backend ကနေ ပို့ပေးမည့် Total Response Time (ms)
                'duration' => $durationSeconds,              // Backend ကနေ ပို့ပေးမည့် Duration (seconds)
            ];

            // Collect all unique timestamps from this server
            $allTimestamps = array_merge($allTimestamps, array_keys($rawHistory[$host]['throughput']));
        }

        // Build a unified timeline for the last 60 seconds
        $allTimestamps = array_unique($allTimestamps);
        sort($allTimestamps);
        $recentTimestamps = array_slice($allTimestamps, -60, 60);

        $graphData = [];
        foreach ($recentTimestamps as $time) {
            $point = ['time' => date('H:i:s', $time)];

            foreach ($containers as $name => $host) {
                $reqs = isset($rawHistory[$host]['throughput'][$time]) ? (int)$rawHistory[$host]['throughput'][$time] : 0;
                $totalLat = isset($rawHistory[$host]['latency'][$time]) ? (int)$rawHistory[$host]['latency'][$time] : 0;

                // Add specific data points for this server's graph line
                $point["{$host}_throughput"] = $reqs;
                $point["{$host}_latency"] = $reqs > 0 ? round($totalLat / $reqs) : 0;
            }
            $graphData[] = $point;
        }

        return response()->json([
            'active_servers' => $activeCount,
            'servers' => $stats,
            'graph' => array_values($graphData)
        ]);
    }

    public function resetStats()
    {
        $keysToDestroy = [
            'cluster_traffic_counts',
            'cluster_traffic_latency',
            'cluster_traffic_success',
            'cluster_traffic_fail',
        ];

        // Also destroy the dynamic time-series keys
        foreach (['backend_1', 'backend_2', 'backend_3'] as $host) {
            $keysToDestroy[] = "cluster_throughput_history_{$host}";
            $keysToDestroy[] = "cluster_latency_history_{$host}";
        }

        Redis::del($keysToDestroy);

        return response()->json([
            'message' => 'Cluster telemetry data has been completely reset.'
        ]);
    }
}
