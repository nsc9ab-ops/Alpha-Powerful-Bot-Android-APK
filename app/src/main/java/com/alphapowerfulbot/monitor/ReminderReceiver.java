package com.alphapowerfulbot.monitor;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public final class ReminderReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        String message = intent.getStringExtra("message");
        if (message == null || message.trim().isEmpty()) message = "Your LUXTIME reminder";
        NotificationManager manager = (NotificationManager)context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;
        if (Build.VERSION.SDK_INT >= 26) manager.createNotificationChannel(
                new NotificationChannel("luxtime_reminders", "LUXTIME reminders", NotificationManager.IMPORTANCE_HIGH));
        Intent open = new Intent(context, MainActivity.class);
        PendingIntent launch = PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(context, "luxtime_reminders")
                : new Notification.Builder(context);
        Notification notification = builder.setSmallIcon(R.drawable.ic_alpha_icon)
                .setContentTitle("LUXTIME reminder").setContentText(message)
                .setContentIntent(launch).setAutoCancel(true).setCategory(Notification.CATEGORY_REMINDER).build();
        manager.notify((int)(System.currentTimeMillis() & 0x7fffffff), notification);
    }
}
