package com.study.dailytasks;

import android.content.Intent;
import android.os.Build;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "TimerLockScreen")
public class TimerLockScreenPlugin extends Plugin {
    @PluginMethod
    public void startTimer(PluginCall call) {
        long seconds = Math.max(1L, call.getLong("durationSeconds", 1L));
        String mode = call.getString("mode", "focus");
        boolean soundEnabled = call.getBoolean("soundEnabled", true);
        Intent intent = new Intent(getContext(), TimerForegroundService.class);
        intent.setAction(TimerForegroundService.ACTION_START);
        intent.putExtra(TimerForegroundService.EXTRA_DURATION_SECONDS, seconds);
        intent.putExtra(TimerForegroundService.EXTRA_MODE, mode);
        intent.putExtra(TimerForegroundService.EXTRA_SOUND_ENABLED, soundEnabled);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) getContext().startForegroundService(intent);
            else getContext().startService(intent);
            call.resolve();
        } catch (Exception error) {
            call.reject("Unable to start the Android lock-screen timer service", error);
        }
    }

    @PluginMethod
    public void stopTimer(PluginCall call) {
        try {
            Intent intent = new Intent(getContext(), TimerForegroundService.class);
            intent.setAction(TimerForegroundService.ACTION_STOP);
            getContext().startService(intent);
            getContext().stopService(intent);
            call.resolve();
        } catch (Exception error) {
            call.reject("Unable to stop the Android lock-screen timer service", error);
        }
    }
}
