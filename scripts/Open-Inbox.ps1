# Windows owner helper. No secret in the URL, console, command arguments or repository.
$ErrorActionPreference = 'Stop'
$keyFile=Join-Path $env:LOCALAPPDATA 'IneshDev\Inbox\owner-v1.xml'
$secret=Import-Clixml -LiteralPath $keyFile
$key=[Net.NetworkCredential]::new('', $secret).Password
if ($key -cnotmatch '^[a-f0-9]{64}$') { throw 'The owner key could not be unlocked.' }
Add-Type -AssemblyName PresentationCore
$clip=[Windows.DataObject]::new()
$clip.SetText($key)
$clip.SetData('ExcludeClipboardContentFromMonitorProcessing',[IO.MemoryStream]::new([byte[]](1,0,0,0)))
$clip.SetData('CanIncludeInClipboardHistory',[IO.MemoryStream]::new([byte[]](0,0,0,0)))
$clip.SetData('CanUploadToCloudClipboard',[IO.MemoryStream]::new([byte[]](0,0,0,0)))
[Windows.Clipboard]::SetDataObject($clip,$true)
Write-Output 'Paste into Sign-in key only at https://ineshdev.us/admin/login/ and select Sign in. Clipboard clears in 60 seconds.'
try {
  Start-Sleep -Seconds 60
} finally {
  if ([Windows.Clipboard]::GetText() -ceq $key) { [Windows.Clipboard]::Clear() }
}
