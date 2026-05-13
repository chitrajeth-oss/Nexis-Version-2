$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$outDir = Join-Path $PSScriptRoot "..\public\brand"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

function Remove-BlackBackground {
  param([System.Drawing.Bitmap]$Bmp)

  $thresh = 28
  for ($y = 0; $y -lt $Bmp.Height; $y++) {
    for ($x = 0; $x -lt $Bmp.Width; $x++) {
      $c = $Bmp.GetPixel($x, $y)
      if ($c.R -le $thresh -and $c.G -le $thresh -and $c.B -le $thresh) {
        $Bmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
      }
    }
  }
}

function Save-ArgbBitmap {
  param(
    [System.Drawing.Bitmap]$Bmp,
    [string]$DestPath
  )
  Remove-BlackBackground -Bmp $Bmp
  $Bmp.Save($DestPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $Bmp.Dispose()
}

# Logo 1 sheet: left = stacked option, right = horizontal option (1536 x 1024)
$logo1 = Join-Path $root "Nexis Logo 1.png"
$img1 = [System.Drawing.Image]::FromFile($logo1)
try {
  $half = [int][Math]::Floor($img1.Width / 2)

  $full = New-Object System.Drawing.Bitmap $img1.Width, $img1.Height, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($full)
  $g.DrawImage($img1, 0, 0, $img1.Width, $img1.Height)
  $g.Dispose()

  $rectRight = New-Object System.Drawing.Rectangle $half, 0, ($img1.Width - $half), $img1.Height
  $bmpH = $full.Clone($rectRight, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $full.Dispose()

  $horizontalPath = Join-Path $outDir "nexis-logo-horizontal.png"
  Save-ArgbBitmap -Bmp $bmpH -DestPath $horizontalPath
  Write-Host "Wrote $horizontalPath"
}
finally {
  $img1.Dispose()
}

# Full stacked master (includes tagline)
$logo2 = Join-Path $root "Nexis Logo 2.png"
if (Test-Path $logo2) {
  $img2 = [System.Drawing.Image]::FromFile($logo2)
  try {
    $full2 = New-Object System.Drawing.Bitmap $img2.Width, $img2.Height, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g2 = [System.Drawing.Graphics]::FromImage($full2)
    $g2.DrawImage($img2, 0, 0, $img2.Width, $img2.Height)
    $g2.Dispose()

    $stackedPath = Join-Path $outDir "nexis-logo-stacked.png"
    Save-ArgbBitmap -Bmp $full2 -DestPath $stackedPath
    Write-Host "Wrote $stackedPath"
  }
  finally {
    $img2.Dispose()
  }
}
