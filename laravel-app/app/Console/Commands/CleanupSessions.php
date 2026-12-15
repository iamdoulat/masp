<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\ServiceSession;
use Carbon\Carbon;

class CleanupSessions extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'sessions:cleanup';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Cleanup stale sessions that have stopped pulsing';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $threshold = now()->subMinutes(5);

        $count = ServiceSession::where('status', 'active')
            ->where('last_pulse_at', '<', $threshold)
            ->update(['status' => 'revoked']);

        if ($count > 0) {
            $this->info("Cleaned up {$count} stale sessions.");
        }
    }
}
