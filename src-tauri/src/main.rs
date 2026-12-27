// Prevents additional console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::LogicalSize;

#[tauri::command]
fn set_always_on_top(window: tauri::WebviewWindow, pinned: bool) -> Result<(), String> {
    window
        .set_always_on_top(pinned)
        .map_err(|err| err.to_string())
}

#[tauri::command]
fn set_mini_mode(window: tauri::WebviewWindow, mini: bool) -> Result<(), String> {
    let size = if mini {
        LogicalSize::new(460.0, 660.0)
    } else {
        LogicalSize::new(1200.0, 760.0)
    };
    window.set_size(size).map_err(|err| err.to_string())?;
    window
        .set_always_on_top(mini)
        .map_err(|err| err.to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![set_always_on_top, set_mini_mode])
        .run(tauri::generate_context!())
        .expect("error while running Loftin desktop app");
}
