const CARPETAS_DE_PAQUETES: [&str; 2] = ["windowsapps", "systemapps"];

pub fn familia_de_ruta(ruta: &str) -> Option<String> {
    let mut partes = ruta.split(['\\', '/']);
    partes.find(|p| CARPETAS_DE_PAQUETES.contains(&p.to_ascii_lowercase().as_str()))?;
    let carpeta = partes.next()?;
    partes.next()?;
    familia_de_carpeta(carpeta)
}

fn familia_de_carpeta(carpeta: &str) -> Option<String> {
    let (nombre, editor) = match carpeta.split('_').collect::<Vec<_>>()[..] {
        [nombre, editor] | [nombre, _, _, _, editor] => (nombre, editor),
        _ => return None,
    };
    (!nombre.is_empty() && !editor.is_empty()).then(|| format!("{nombre}_{editor}"))
}

pub fn identidad(exe: &str, ruta: Option<&str>) -> String {
    ruta.and_then(familia_de_ruta).unwrap_or_else(|| exe.to_string()).to_lowercase()
}

#[cfg(test)]
mod tests {
    use super::*;

    const TELEFONO: &str = r"C:\Program Files\WindowsApps\Microsoft.YourPhone_1.24092.123.0_x64__8wekyb3d8bbwe\PhoneExperienceHost.exe";

    #[test]
    fn una_app_de_la_store_da_su_familia_sin_version_ni_arquitectura() {
        assert_eq!(familia_de_ruta(TELEFONO).as_deref(), Some("Microsoft.YourPhone_8wekyb3d8bbwe"));
    }

    #[test]
    fn la_carpeta_windowsapps_se_reconoce_sin_importar_mayusculas_ni_unidad() {
        let ruta = r"d:\windowsapps\SpotifyAB.SpotifyMusic_1.250.0.0_x64__zpdnekdrzrea0\Spotify.exe";
        assert_eq!(familia_de_ruta(ruta).as_deref(), Some("SpotifyAB.SpotifyMusic_zpdnekdrzrea0"));
    }

    #[test]
    fn una_app_del_sistema_ya_usa_la_familia_como_carpeta() {
        let ruta = r"C:\Windows\SystemApps\Microsoft.Windows.StartMenuExperienceHost_cw5n1h2txyewy\StartMenuExperienceHost.exe";
        assert_eq!(
            familia_de_ruta(ruta).as_deref(),
            Some("Microsoft.Windows.StartMenuExperienceHost_cw5n1h2txyewy")
        );
    }

    #[test]
    fn un_programa_comun_no_tiene_familia() {
        assert_eq!(familia_de_ruta(r"C:\Program Files\Discord\Discord.exe"), None);
        assert_eq!(familia_de_ruta(r"C:\Program Files\WindowsApps\suelto.exe"), None);
        assert_eq!(familia_de_ruta(r"C:\Program Files\WindowsApps\Raro_1.0_x64\app.exe"), None);
    }

    #[test]
    fn la_identidad_de_una_app_de_la_store_es_su_familia_en_minusculas() {
        assert_eq!(identidad("PhoneExperienceHost.exe", Some(TELEFONO)), "microsoft.yourphone_8wekyb3d8bbwe");
    }

    #[test]
    fn la_identidad_de_un_programa_comun_es_su_exe_en_minusculas() {
        assert_eq!(
            identidad("Discord.exe", Some(r"C:\Users\x\AppData\Local\Discord\Discord.exe")),
            "discord.exe"
        );
        assert_eq!(identidad("Discord.exe", None), "discord.exe");
    }
}
