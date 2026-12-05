package com.study.dailytasks;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import androidx.core.app.NotificationCompat;

public class TimerForegroundService extends Service {
    public static final String ACTION_START = "com.study.dailytasks.timer.START";
    public static final String ACTION_STOP = "com.study.dailytasks.timer.STOP";
    public static final String EXTRA_DURATION_SECONDS = "durationSeconds";
    public static final String EXTRA_MODE = "mode";
    public static final String EXTRA_SOUND_ENABLED = "soundEnabled";

    private static final int NOTIFICATION_ID = 9420;
    private static final String CHANNEL_ID = "study_timer_live_v1";
    private static final String PREFS = "study_timer_lock_screen";
    private static final String PREF_DEADLINE = "deadline";
    private static final String PREF_MODE = "mode";
    private static final String PREF_SOUND = "sound";

    private final Handler handler = new Handler(Looper.getMainLooper());
    private long deadlineMillis = 0L;
    private String mode = "focus";
    private boolean soundEnabled = true;
    private ToneGenerator toneGenerator;
    private NotificationManager notificationManager;

    private final Runnable ticker = new Runnable() {
        @Override public void run() {
            long remaining = Math.max(0L, (deadlineMillis - System.currentTimeMillis() + 999L) / 1000L);
            if (remaining <= 0L) {
                handler.removeCallbacks(this);
                getSharedPreferences(PREFS, MODE_PRIVATE).edit().clear().apply();
                stopForeground(STOP_FOREGROUND_REMOVE);
                stopSelf();
                return;
            }
            notificationManager.notify(NOTIFICATION_ID, buildNotification());
            if (soundEnabled && toneGenerator != null) {
                try { toneGenerator.startTone(ToneGenerator.TONE_PROP_BEEP2, 55); } catch (Exception ignored) {}
            }
            handler.postDelayed(this, 1000L);
        }
    };

    @Override public void onCreate() {
        super.onCreate();
        notificationManager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        createChannel();
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            handler.removeCallbacks(ticker);
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().clear().apply();
            stopForeground(STOP_FOREGROUND_REMOVE);
            stopSelf();
            return START_NOT_STICKY;
        }

        if (intent != null && ACTION_START.equals(intent.getAction())) {
            long duration = Math.max(1L, intent.getLongExtra(EXTRA_DURATION_SECONDS, 1L));
            mode = intent.getStringExtra(EXTRA_MODE);
            if (mode == null) mode = "focus";
            soundEnabled = intent.getBooleanExtra(EXTRA_SOUND_ENABLED, true);
            deadlineMillis = System.currentTimeMillis() + duration * 1000L;
            getSharedPreferences(PREFS, MODE_PRIVATE).edit()
                .putLong(PREF_DEADLINE, deadlineMillis)
                .putString(PREF_MODE, mode)
                .putBoolean(PREF_SOUND, soundEnabled)
                .apply();
        } else if (intent == null) {
            android.content.SharedPreferences prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
            deadlineMillis = prefs.getLong(PREF_DEADLINE, 0L);
            mode = prefs.getString(PREF_MODE, "focus");
            soundEnabled = prefs.getBoolean(PREF_SOUND, true);
        }

        if (deadlineMillis <= System.currentTimeMillis()) {
            stopSelf();
            return START_NOT_STICKY;
        }

        if (soundEnabled && toneGenerator == null) {
            try { toneGenerator = new ToneGenerator(AudioManager.STREAM_NOTIFICATION, 18); } catch (Exception ignored) {}
        }
        Notification notification = buildNotification();
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
        handler.removeCallbacks(ticker);
        handler.post(ticker);
        return START_STICKY;
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || notificationManager == null) return;
        NotificationChannel channel = new NotificationChannel(
            CHANNEL_ID, "مؤقت التركيز على شاشة القفل", NotificationManager.IMPORTANCE_LOW
        );
        channel.setDescription("يعرض الوقت المتبقي لجلسة التركيز أثناء إطفاء الشاشة");
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        channel.setSound(null, null);
        channel.setShowBadge(false);
        notificationManager.createNotificationChannel(channel);
    }

    private Notification buildNotification() {
        Intent launchIntent = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent contentIntent = launchIntent == null ? null : PendingIntent.getActivity(
            this, 9420, launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0)
        );
        String title = "focus".equals(mode) ? "جلسة التركيز مستمرة" : "وقت الاستراحة مستمر";
        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(getApplicationInfo().icon)
            .setContentTitle(title)
            .setContentText("الوقت المتبقي")
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(true)
            .setWhen(deadlineMillis)
            .setUsesChronometer(true)
            .setChronometerCountDown(true)
            .setPriority(NotificationCompat.PRIORITY_LOW);
        if (contentIntent != null) builder.setContentIntent(contentIntent);
        return builder.build();
    }

    @Override public void onTaskRemoved(Intent rootIntent) {
        // Keep the user-started countdown alive if the activity is swiped away.
        super.onTaskRemoved(rootIntent);
    }

    @Override public void onDestroy() {
        handler.removeCallbacks(ticker);
        if (toneGenerator != null) {
            try { toneGenerator.release(); } catch (Exception ignored) {}
            toneGenerator = null;
        }
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }
}
