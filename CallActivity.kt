package com.luxtime.app

import android.app.Activity
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import java.util.Locale

class CallActivity : Activity(), TextToSpeech.OnInitListener {
    private var tts: TextToSpeech? = null
    private lateinit var status: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        tts = TextToSpeech(this, this)
        val label = intent.getStringExtra("label") ?: "Wake-up reminder"

        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(36, 36, 36, 36)
            setBackgroundColor(android.graphics.Color.rgb(8, 13, 20))
        }
        status = TextView(this).apply {
            text = "LUXTIME ASSISTANT\\n\\n$label\\n\\nIncoming simulated call"
            textSize = 25f
            gravity = Gravity.CENTER
            setTextColor(android.graphics.Color.WHITE)
        }
        val answer = Button(this).apply {
            text = "ANSWER"
            setOnClickListener {
                status.text = "Connected • LUXTIME ASSISTANT\\n\\nGood day, sir. This is your reminder. It's time."
                tts?.speak("Good day, sir. This is your reminder. It's time.", TextToSpeech.QUEUE_FLUSH, null, "call")
            }
        }
        val end = Button(this).apply {
            text = "END CALL"
            setOnClickListener { finish() }
        }
        layout.addView(status)
        layout.addView(answer)
        layout.addView(end)
        setContentView(layout)
    }

    override fun onInit(statusCode: Int) {
        if (statusCode == TextToSpeech.SUCCESS) tts?.language = Locale.getDefault()
    }

    override fun onDestroy() {
        tts?.shutdown()
        super.onDestroy()
    }
}
