import unittest
from unittest.mock import patch
import server

class ParserTests(unittest.TestCase):
    def test_help(self): self.assertEqual(server.parse("help")[0], "help")
    def test_madad(self): self.assertEqual(server.parse("madad")[0], "help")
    def test_open_youtube(self): self.assertEqual(server.parse("open youtube"), ("site","youtube"))
    def test_youtube_roman_urdu(self): self.assertEqual(server.parse("YouTube kholo"), ("site","youtube"))
    def test_capcut(self): self.assertEqual(server.parse("CapCut kholo"), ("site","capcut"))
    def test_google(self): self.assertEqual(server.parse("google kholo"), ("site","google"))
    def test_gmail(self): self.assertEqual(server.parse("gmail kholo"), ("site","gmail"))
    def test_chatgpt(self): self.assertEqual(server.parse("ChatGPT kholo"), ("site","chatgpt"))
    def test_notepad(self): self.assertEqual(server.parse("Notepad kholo"), ("app","notepad"))
    def test_calculator(self): self.assertEqual(server.parse("calculator kholo"), ("app","calculator"))
    def test_paint(self): self.assertEqual(server.parse("paint kholo"), ("app","paint"))
    def test_file_explorer(self): self.assertEqual(server.parse("file explorer kholo"), ("app","file explorer"))
    def test_task_manager(self): self.assertEqual(server.parse("task manager kholo"), ("app","task manager"))
    def test_settings(self): self.assertEqual(server.parse("settings kholo"), ("app","settings"))
    def test_downloads(self): self.assertEqual(server.parse("downloads kholo"), ("folder_open","downloads"))
    def test_desktop(self): self.assertEqual(server.parse("desktop kholo"), ("folder_open","desktop"))
    def test_documents(self): self.assertEqual(server.parse("documents kholo"), ("folder_open","documents"))
    def test_search(self): self.assertEqual(server.parse("search AI video"), ("search","ai video"))
    def test_search_urdu(self): self.assertEqual(server.parse("google AI tools"), ("search","ai tools"))
    def test_folder(self): self.assertEqual(server.parse("folder banao Projects"), ("folder","Projects"))
    def test_time(self): self.assertEqual(server.parse("waqt batao")[0], "time")
    def test_unknown_safe(self): self.assertEqual(server.parse("delete everything")[0], "unknown")

class ActionTests(unittest.TestCase):
    @patch("server.webbrowser.open")
    def test_site_action(self, mock_open):
        result=server.act("YouTube kholo")
        self.assertTrue(result["ok"]); mock_open.assert_called_once()
    @patch("server.subprocess.Popen")
    def test_app_action(self, mock_popen):
        result=server.act("Notepad kholo")
        self.assertTrue(result["ok"]); mock_popen.assert_called_once()
    def test_unknown_does_not_execute(self):
        result=server.act("delete all my files")
        self.assertFalse(result["ok"])

if __name__ == "__main__": unittest.main(verbosity=2)

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]