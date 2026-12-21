#!/usr/bin/env python3
"""Native GTK4 + Libadwaita + WebKitGTK 6 desktop shell for Tamara."""

import atexit
import os
import signal
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request

import gi

gi.require_version("Gtk", "4.0")
gi.require_version("Adw", "1")
gi.require_version("WebKit", "6.0")

from gi.repository import Adw, Gdk, Gio, GLib, Gtk, WebKit  # noqa: E402

try:
    from gi.repository import GLibUnix  # type: ignore[attr-defined]
except ImportError:
    GLibUnix = None  # type: ignore[assignment]

APP_ID = "io.github.minster23.Tamara"
APP_TITLE = "Tamara"
APP_ROOT = os.environ.get("TAMARA_APP_ROOT", "/app/lib/tamara")
NODE_BIN = os.environ.get("TAMARA_NODE_BIN", "/app/bin/node")


def pick_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


class TamaraServer:
    """Manages the local Node.js Express + SQLite backend process."""

    def __init__(self) -> None:
        self.port = pick_free_port()
        self.base_url = f"http://127.0.0.1:{self.port}"
        self.process: subprocess.Popen[bytes] | None = None

    def start(self) -> None:
        if self.process is not None and self.process.poll() is None:
            return

        xdg_data = os.environ.get("XDG_DATA_HOME") or os.path.expanduser(
            "~/.local/share"
        )
        data_dir = os.path.join(xdg_data, "tamara", "data")
        media_dir = os.path.join(xdg_data, "tamara", "media")
        os.makedirs(data_dir, exist_ok=True)
        os.makedirs(media_dir, exist_ok=True)

        env = os.environ.copy()
        env["NODE_ENV"] = "production"
        env["HOST"] = "127.0.0.1"
        env["PORT"] = str(self.port)
        env["TAMARA_DATA_DIR"] = data_dir
        env["TAMARA_MEDIA_DIR"] = media_dir
        env["TAMARA_DIST_DIR"] = os.path.join(APP_ROOT, "dist")

        server_entry = os.path.join(
            APP_ROOT, "dist-server", "server", "index.js"
        )
        self.process = subprocess.Popen(
            [NODE_BIN, server_entry],
            cwd=APP_ROOT,
            env=env,
        )

    def wait_until_ready(self, timeout_seconds: float = 15.0) -> tuple[bool, str]:
        deadline = time.monotonic() + timeout_seconds
        health_url = f"{self.base_url}/api/health"
        last_error = "Timed out waiting for Tamara server."

        while time.monotonic() < deadline:
            if self.process is not None and self.process.poll() is not None:
                return (
                    False,
                    f"Tamara backend exited unexpectedly (code {self.process.returncode}).",
                )
            try:
                with urllib.request.urlopen(health_url, timeout=1.0) as resp:
                    if resp.status == 200:
                        return (True, "")
            except (urllib.error.URLError, TimeoutError, OSError) as exc:
                last_error = str(exc)
            time.sleep(0.05)

        return (False, last_error)

    def stop(self) -> None:
        proc = self.process
        if proc is None:
            return
        if proc.poll() is None:
            try:
                proc.terminate()
                proc.wait(timeout=4.0)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait(timeout=2.0)
            except OSError:
                pass
        self.process = None


class TamaraWindow(Gtk.ApplicationWindow):
    """Main desktop window hosting Tamara in WebKitGTK 6."""

    def __init__(self, app: "TamaraApplication", server: TamaraServer) -> None:
        super().__init__(application=app, title=APP_TITLE)
        self.server = server
        self.set_default_size(1320, 840)

        self.stack = Gtk.Stack()
        self.stack.set_transition_type(Gtk.StackTransitionType.CROSSFADE)
        self.stack.set_transition_duration(180)
        self.set_child(self.stack)

        # Loading view shown briefly while Node + SQLite boots
        loading_box = Gtk.Box(
            orientation=Gtk.Orientation.VERTICAL,
            spacing=14,
            halign=Gtk.Align.CENTER,
            valign=Gtk.Align.CENTER,
        )
        spinner = Gtk.Spinner(spinning=True)
        spinner.set_size_request(36, 36)
        loading_label = Gtk.Label(label="Starting Tamara…")
        loading_label.add_css_class("title-3")
        loading_box.append(spinner)
        loading_box.append(loading_label)
        self.stack.add_named(loading_box, "loading")

        # Error fallback view
        self.error_page = Adw.StatusPage(
            icon_name="dialog-error-symbolic",
            title="Unable to start Tamara",
            description="",
        )
        self.stack.add_named(self.error_page, "error")

        # Persistent WebKit network session inside XDG sandbox dirs
        xdg_data = os.environ.get("XDG_DATA_HOME") or os.path.expanduser(
            "~/.local/share"
        )
        xdg_cache = os.environ.get("XDG_CACHE_HOME") or os.path.expanduser(
            "~/.cache"
        )
        wk_data = os.path.join(xdg_data, "tamara", "webkit")
        wk_cache = os.path.join(xdg_cache, "tamara", "webkit")
        os.makedirs(wk_data, exist_ok=True)
        os.makedirs(wk_cache, exist_ok=True)

        self.network_session = WebKit.NetworkSession.new(wk_data, wk_cache)
        self.network_session.connect(
            "download-started", self._on_download_started
        )

        self.webview = WebKit.WebView(network_session=self.network_session)
        self.webview.set_hexpand(True)
        self.webview.set_vexpand(True)

        settings = self.webview.get_settings()
        settings.set_enable_javascript(True)
        settings.set_enable_webgl(True)
        settings.set_javascript_can_access_clipboard(True)
        settings.set_enable_developer_extras(
            bool(os.environ.get("TAMARA_DEVTOOLS"))
        )

        self.webview.connect("decide-policy", self._on_decide_policy)
        self.webview.connect("create", self._on_create_webview)
        self.webview.connect("notify::title", self._on_title_changed)

        # Keyboard shortcuts (Ctrl+R reload, Ctrl+Shift+I devtools)
        key_ctrl = Gtk.EventControllerKey()
        key_ctrl.connect("key-pressed", self._on_key_pressed)
        self.add_controller(key_ctrl)

        self.stack.add_named(self.webview, "web")
        self.stack.set_visible_child_name("loading")

        self._boot_server_async()

    def _boot_server_async(self) -> None:
        def worker() -> None:
            try:
                self.server.start()
                ok, err = self.server.wait_until_ready()
            except Exception as exc:  # noqa: BLE001
                ok, err = False, str(exc)
            GLib.idle_add(self._on_server_ready, ok, err)

        threading.Thread(target=worker, daemon=True).start()

    def _on_server_ready(self, ok: bool, err: str) -> bool:
        if ok:
            self.webview.load_uri(f"{self.server.base_url}/")
            self.stack.set_visible_child_name("web")
        else:
            self.error_page.set_description(err)
            self.stack.set_visible_child_name("error")
        return False

    def _is_internal_uri(self, uri: str) -> bool:
        if not uri:
            return True
        if uri.startswith(("blob:", "data:", "about:")):
            return True
        return uri.startswith(self.server.base_url)

    def _open_external(self, uri: str) -> None:
        launcher = Gtk.UriLauncher.new(uri)
        launcher.launch(self, None, None, None)

    def _on_decide_policy(
        self,
        _webview: WebKit.WebView,
        decision: WebKit.PolicyDecision,
        decision_type: WebKit.PolicyDecisionType,
    ) -> bool:
        if decision_type in (
            WebKit.PolicyDecisionType.NAVIGATION_ACTION,
            WebKit.PolicyDecisionType.NEW_WINDOW_ACTION,
        ):
            nav_action = decision.get_navigation_action()
            request = nav_action.get_request() if nav_action else None
            uri = request.get_uri() if request else ""
            if uri.startswith(("http://", "https://")) and not self._is_internal_uri(
                uri
            ):
                decision.ignore()
                self._open_external(uri)
                return True
        return False

    def _on_create_webview(
        self, _webview: WebKit.WebView, nav_action: WebKit.NavigationAction
    ) -> Gtk.Widget | None:
        request = nav_action.get_request()
        uri = request.get_uri() if request else ""
        if uri.startswith(("http://", "https://")):
            if self._is_internal_uri(uri):
                self.webview.load_uri(uri)
            else:
                self._open_external(uri)
        return None

    def _on_download_started(
        self, _session: WebKit.NetworkSession, download: WebKit.Download
    ) -> None:
        download.connect("decide-destination", self._on_decide_destination)

    def _on_decide_destination(
        self, download: WebKit.Download, suggested_filename: str
    ) -> bool:
        dialog = Gtk.FileDialog()
        dialog.set_title("Export File")
        dialog.set_initial_name(suggested_filename or "tamara-export.json")

        def on_save_finish(
            file_dialog: Gtk.FileDialog, result: Gio.AsyncResult
        ) -> None:
            try:
                gfile = file_dialog.save_finish(result)
                path = gfile.get_path() if gfile else None
                if path:
                    download.set_destination(path)
                else:
                    download.cancel()
            except GLib.Error:
                download.cancel()

        dialog.save(self, None, on_save_finish)
        return True

    def _on_title_changed(
        self, webview: WebKit.WebView, _pspec: object
    ) -> None:
        title = webview.get_title()
        self.set_title(title if title else APP_TITLE)

    def _on_key_pressed(
        self,
        _controller: Gtk.EventControllerKey,
        keyval: int,
        _keycode: int,
        state: Gdk.ModifierType,
    ) -> bool:
        ctrl = bool(state & Gdk.ModifierType.CONTROL_MASK)
        shift = bool(state & Gdk.ModifierType.SHIFT_MASK)

        if ctrl and not shift and keyval in (Gdk.KEY_r, Gdk.KEY_R):
            self.webview.reload()
            return True

        if ctrl and shift and keyval in (Gdk.KEY_I, Gdk.KEY_i):
            settings = self.webview.get_settings()
            settings.set_enable_developer_extras(True)
            self.webview.get_inspector().show()
            return True

        return False


class TamaraApplication(Adw.Application):
    """Single-instance Libadwaita application."""

    def __init__(self) -> None:
        super().__init__(
            application_id=APP_ID,
            flags=Gio.ApplicationFlags.DEFAULT_FLAGS,
        )
        self.server = TamaraServer()
        self.window: TamaraWindow | None = None
        atexit.register(self.server.stop)

    def do_activate(self) -> None:
        if self.window is None:
            self.window = TamaraWindow(self, self.server)
        self.window.present()

    def do_shutdown(self) -> None:
        self.server.stop()
        Adw.Application.do_shutdown(self)


def main() -> int:
    app = TamaraApplication()

    def handle_unix_signal() -> bool:
        app.server.stop()
        app.quit()
        return GLib.SOURCE_REMOVE

    if GLibUnix is not None and hasattr(GLibUnix, "signal_add"):
        GLibUnix.signal_add(GLib.PRIORITY_DEFAULT, signal.SIGTERM, handle_unix_signal)
        GLibUnix.signal_add(GLib.PRIORITY_DEFAULT, signal.SIGINT, handle_unix_signal)
    else:
        GLib.unix_signal_add(GLib.PRIORITY_DEFAULT, signal.SIGTERM, handle_unix_signal)
        GLib.unix_signal_add(GLib.PRIORITY_DEFAULT, signal.SIGINT, handle_unix_signal)

    return app.run(sys.argv)


if __name__ == "__main__":
    raise SystemExit(main())
