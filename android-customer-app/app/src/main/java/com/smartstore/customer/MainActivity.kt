package com.smartstore.customer

import android.os.Bundle
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity

/**
 * SmartStore 3D - Dedicated Customer Storefront Android App
 * Bound exclusively to the assigned STORE_ID
 * Copyright (c) 2026 Eng. Mustafa Al-Fahmawi | +962787774183
 */
class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView
    private val githubPagesUrl = "https://Mostafa17-1992.github.io/smartstore-3d/web-github-pages/index.html"
    private val boundStoreId = "ST-1001" // Updated automatically per created store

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
        webView.loadUrl("$githubPagesUrl?store=$boundStoreId&mode=customer")
    }

    override fun onBackPressed() {
        if (webView.canGoBack()) webView.goBack() else super.onBackPressed()
    }
}
