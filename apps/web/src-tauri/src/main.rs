#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{collections::HashMap, io::Write, path::PathBuf, sync::Mutex};
use tauri::State;

#[derive(Default)]
struct Destinations(Mutex<HashMap<String, PathBuf>>);

// Paths never cross the IPC boundary. Only a native user-picked project can be saved again.
#[tauri::command]
async fn save_document(
    name: String, content: String, project_id: String, save_as: bool,
    destinations: State<'_, Destinations>,
) -> Result<bool, String> {
    if content.len() > 16 * 1024 * 1024 || name.len() > 140 ||
        !name.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'.' || b == b'-') {
        return Err("Invalid file name or document size".into());
    }
    let extension = name.rsplit('.').next().unwrap_or_default();
    if !matches!(extension, "json" | "html" | "txt" | "py" | "mjs") {
        return Err("Unsupported export format".into());
    }
    let project = !project_id.is_empty();
    if project && name != format!("{}.templora.json", project_id) {
        return Err("Only project files support repeated saves".into());
    }
    let prior = if project && !save_as {
        destinations.0.lock().map_err(|_| "File state unavailable")?.get(&project_id).cloned()
    } else { None };
    let path = match prior {
        Some(p) => p,
        None => {
            let selected = rfd::AsyncFileDialog::new()
                .set_file_name(&name)
                .add_filter("Templora export", &[extension])
                .save_file().await;
            match selected {
                Some(f) => f.path().to_owned(),
                None => return Ok(false),
            }
        }
    };
    if path.extension().and_then(|e| e.to_str()) != Some(extension) ||
       (project && !path.to_string_lossy().ends_with(".templora.json")) {
        return Err("Keep the suggested file extension".into());
    }
    let folder = path.parent().ok_or("Invalid destination")?;
    let mut temp = tempfile::NamedTempFile::new_in(folder).map_err(|_| "Cannot create temporary file")?;
    temp.write_all(content.as_bytes()).map_err(|_| "Write failed")?;
    temp.as_file().sync_all().map_err(|_| "Flush failed")?;
    temp.persist(&path).map_err(|_| "Cannot replace this file")?;
    if project {
        destinations.0.lock().map_err(|_| "File state unavailable")?.insert(project_id, path);
    }
    Ok(true)
}

fn main() {
    tauri::Builder::default()
        .manage(Destinations::default())
        .invoke_handler(tauri::generate_handler![save_document])
        .run(tauri::generate_context!())
        .expect("Unable to launch Templora Studio");
}
