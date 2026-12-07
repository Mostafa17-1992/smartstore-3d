package com.smartstore.admin

import android.os.Bundle
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity

/**
 * SmartStore 3D - Admin & Staff Universal Android App
 * Connects to any store via Store ID + GM/Staff Username & Password
 * Copyright (c) 2026 Eng. Mustafa Al-Fahmawi | +962787774183
 */
class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView
    private val githubPagesUrl = "https://Mostafa17-1992.github.io/smartstore-3d/web-github-pages/index.html"

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        webView = WebView(this)
        setContentView(webView)

        val settings: WebSettings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.allowFileAccess = true
        settings.databaseEnabled = true

        webView.webViewClient = WebViewClient()
        webView.webChromeClient = WebChromeClient()

        // Optional: pass storeId via Intent or prompt inside the web app
        val storeId = intent.getStringExtra("STORE_ID") ?: "ST-1001"
        webView.loadUrl("$githubPagesUrl?store=$storeId&mode=admin")
    }

    override fun onBackPressed() {
        if (webView.canGoBack()) webView.goBack() else super.onBackPressed()
    }
}
