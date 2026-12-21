# 只读 CDP 探测：在已登录的店小秘 Chrome (127.0.0.1:9223) 新开标签页，读取结构性信息后关闭。
# 只做导航与读取，不点击任何写操作按钮，不导出、不提交、不改数据。
# 用法: pwsh -File tools/cdp_probe.ps1 -Url <页面URL> -OutFile <证据JSON路径> [-Expression <JS>] [-WaitSeconds 9]
param(
  [Parameter(Mandatory = $true)][string]$Url,
  [Parameter(Mandatory = $true)][string]$OutFile,
  [string]$Expression = '',
  [string]$ExpressionFile = '',
  [int]$WaitSeconds = 9,
  [int]$CdpPort = 9223
)

$ErrorActionPreference = 'Stop'
$env:NO_PROXY = '*'
$env:no_proxy = '*'
Remove-Item Env:http_proxy, Env:HTTP_PROXY, Env:https_proxy, Env:HTTPS_PROXY -ErrorAction SilentlyContinue

$defaultExpr = @'
(() => {
  const t = (e) => ((e && e.innerText) || '').replace(/\s+/g, ' ').trim();
  const heads = Array.from(document.querySelectorAll('.vxe-header--column .vxe-cell, .vxe-header--row th, th')).map(t).filter(Boolean);
  const rows = document.querySelectorAll('.vxe-body--row');
  const body = document.body.innerText || '';
  const m = body.match(/共\s*([\d,]+)\s*条/);
  const firstRowCells = rows[0] ? rows[0].children.length : 0;
  return JSON.stringify({
    href: location.href,
    title: document.title,
    headerCount: new Set(heads).size,
    headers: Array.from(new Set(heads)).slice(0, 40),
    rowCount: rows.length,
    firstRowCellCount: firstRowCells,
    totalText: m ? m[1] : null,
    bodyHead: body.replace(/\s+/g, ' ').trim().slice(0, 600)
  });
})()
'@
if (-not [string]::IsNullOrWhiteSpace($ExpressionFile)) {
  if (-not (Test-Path $ExpressionFile)) { throw "ExpressionFile not found: $ExpressionFile" }
  $Expression = Get-Content -Path $ExpressionFile -Raw -Encoding UTF8
}
if ([string]::IsNullOrWhiteSpace($Expression)) { $Expression = $defaultExpr }

$probedAt = (Get-Date).ToString('yyyy-MM-ddTHH:mm:sszzz')
$result = [ordered]@{
  url          = $Url
  probedAt     = $probedAt
  channel      = 'local-raw-cdp-pwsh(ClientWebSocket)'
  ok           = $false
  tabId        = $null
  page         = $null
  error        = $null
  browser      = $null
}

$tabId = $null
$socket = $null
try {
  $version = Invoke-RestMethod -Uri "http://127.0.0.1:$CdpPort/json/version" -TimeoutSec 10
  $result.browser = $version.Browser

  $created = Invoke-RestMethod -Method Put -Uri "http://127.0.0.1:$CdpPort/json/new?$([uri]::EscapeDataString($Url))" -TimeoutSec 20
  $tabId = $created.id
  $result.tabId = $tabId

  $socket = New-Object System.Net.WebSockets.ClientWebSocket
  $ct = [Threading.CancellationToken]::None
  $socket.ConnectAsync([uri]$created.webSocketDebuggerUrl, $ct).Wait()

  $script:cdpId = 0
  function Invoke-Cdp {
    param([string]$Method, $Params)
    $script:cdpId++
    $myId = $script:cdpId
    $json = @{ id = $myId; method = $Method; params = $Params } | ConvertTo-Json -Depth 10 -Compress
    $bytes = [Text.Encoding]::UTF8.GetBytes($json)
    $socket.SendAsync([ArraySegment[byte]]::new($bytes), [System.Net.WebSockets.WebSocketMessageType]::Text, $true, $ct).Wait()
    $buf = New-Object byte[] 262144
    while ($true) {
      $sb = New-Object Text.StringBuilder
      do {
        $r = $socket.ReceiveAsync([ArraySegment[byte]]::new($buf), $ct).Result
        [void]$sb.Append([Text.Encoding]::UTF8.GetString($buf, 0, $r.Count))
      } while (-not $r.EndOfMessage)
      $obj = $sb.ToString() | ConvertFrom-Json
      if ($obj.PSObject.Properties.Name -contains 'id' -and $obj.id -eq $myId) { return $obj }
    }
  }

  [void](Invoke-Cdp -Method 'Runtime.enable' -Params @{})
  Start-Sleep -Seconds $WaitSeconds

  $res = Invoke-Cdp -Method 'Runtime.evaluate' -Params @{ expression = $Expression; returnByValue = $true; awaitPromise = $true }
  if ($res.result -and $res.result.result -and $res.result.result.value) {
    $result.page = $res.result.result.value | ConvertFrom-Json
    $result.ok = $true
  }
  else {
    $result.error = 'Runtime.evaluate 未返回 value'
    $result.raw = $res | ConvertTo-Json -Depth 8 -Compress
  }
}
catch {
  $result.error = $_.Exception.Message
}
finally {
  if ($socket) { try { $socket.Dispose() } catch {} }
  if ($tabId) { try { Invoke-RestMethod -Uri "http://127.0.0.1:$CdpPort/json/close/$tabId" -TimeoutSec 10 | Out-Null } catch {} }
  $dir = Split-Path -Parent $OutFile
  if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
  $result | ConvertTo-Json -Depth 8 | Set-Content -Path $OutFile -Encoding UTF8
  Write-Output ('RESULT_FILE ' + $OutFile)
  $result | ConvertTo-Json -Depth 8
}
