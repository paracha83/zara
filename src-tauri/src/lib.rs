#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // The frontend requests media only from explicit Start Voice / Enable Camera
        // actions. Do not grant any other WebView permission automatically; Windows
        // desktop privacy settings still control whether the hardware can be used.
        .on_permission_request(|_, kind| match kind {
            tauri::webview::PermissionKind::Camera
            | tauri::webview::PermissionKind::Microphone => {
                tauri::webview::PermissionResponse::Allow
            }
            _ => tauri::webview::PermissionResponse::Default,
        })
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .run(tauri::generate_context!())
        .expect("error while running Zara desktop application");
}
