// Prevents additional console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    LogicalSize, Manager,
};

static IS_MINI_MODE: AtomicBool = AtomicBool::new(false);

fn restore_main_window(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn apply_mini_mode(window: &tauri::WebviewWindow, mini: bool) -> Result<(), String> {
    let size = if mini {
        LogicalSize::new(460.0, 660.0)
    } else {
        LogicalSize::new(1200.0, 760.0)
    };
    window.set_size(size).map_err(|err| err.to_string())?;
    window
        .set_always_on_top(mini)
        .map_err(|err| err.to_string())?;
    IS_MINI_MODE.store(mini, Ordering::SeqCst);
    Ok(())
}

#[tauri::command]
fn set_always_on_top(window: tauri::WebviewWindow, pinned: bool) -> Result<(), String> {
    window
        .set_always_on_top(pinned)
        .map_err(|err| err.to_string())
}

#[tauri::command]
fn set_mini_mode(window: tauri::WebviewWindow, mini: bool) -> Result<(), String> {
    apply_mini_mode(&window, mini)
}

#[tauri::command]
fn hide_to_tray(window: tauri::WebviewWindow) -> Result<(), String> {
    window.hide().map_err(|err| err.to_string())
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let show_item = MenuItem::with_id(app, "show", "Show Loftin", true, None::<&str>)?;
            let mini_item =
                MenuItem::with_id(app, "toggle_mini", "Toggle Mini Companion", true, None::<&str>)?;
            let hide_item = MenuItem::with_id(app, "hide", "Hide to Tray", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit Loftin", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_item, &mini_item, &hide_item, &quit_item])?;

            let mut tray_builder = TrayIconBuilder::new()
                .tooltip("Loftin")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => restore_main_window(app),
                    "toggle_mini" => {
                        let next = !IS_MINI_MODE.load(Ordering::SeqCst);
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = apply_mini_mode(&window, next);
                            let _ = window.unminimize();
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                    "hide" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.hide();
                        }
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        restore_main_window(tray.app_handle());
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }

            tray_builder.build(app)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            set_always_on_top,
            set_mini_mode,
            hide_to_tray
        ])
        .run(tauri::generate_context!())
        .expect("error while running Loftin desktop app");
}
