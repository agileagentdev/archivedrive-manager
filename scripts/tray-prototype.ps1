# Developer preview: Windows Forms only; not integrated with the executable.
param([ValidatePattern('^http://127\.0\.0\.1:8787/#[a-f0-9]{48}$')][string]$DashboardUrl)
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$tray = New-Object System.Windows.Forms.NotifyIcon
$tray.Icon = [System.Drawing.SystemIcons]::Application
$tray.Text = 'ArchiveDrive Manager (preview)'
$menu = New-Object System.Windows.Forms.ContextMenuStrip
$open = $menu.Items.Add('Open dashboard')
$open.add_Click({ Start-Process $DashboardUrl })
$exit = $menu.Items.Add('Close tray preview')
$exit.add_Click({ [System.Windows.Forms.Application]::ExitThread() })
$tray.ContextMenuStrip = $menu
$tray.Visible = $true
try { [System.Windows.Forms.Application]::Run() } finally { $tray.Dispose(); $menu.Dispose() }
