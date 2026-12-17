# The site calls these through window.ArtiMenuNative: keep every @JavascriptInterface method and its name.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
