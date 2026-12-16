<#
.SYNOPSIS
  Libera a porta do servidor do Tapdeck no firewall do Windows.
.DESCRIPTION
  Cria uma regra de entrada só para o perfil de rede Privado e só para a rede local.
  Rode em um PowerShell aberto como administrador. Pode ser repetido sem duplicar a regra.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\windows-firewall.ps1
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\windows-firewall.ps1 -Remove
#>
#Requires -RunAsAdministrator
param(
  # A mesma porta de TAPDECK_PORT.
  [ValidateRange(1, 65535)]
  [int]$Port = 3737,
  # Apaga a regra em vez de criar.
  [switch]$Remove
)

$ErrorActionPreference = 'Stop'
$ruleName = 'Tapdeck-Server'

Get-NetFirewallRule -Name $ruleName -ErrorAction SilentlyContinue | Remove-NetFirewallRule

if ($Remove) {
  Write-Host 'Regra do Tapdeck removida.'
  return
}

New-NetFirewallRule -Name $ruleName -DisplayName "Tapdeck (TCP $Port)" `
  -Direction Inbound -Action Allow -Protocol TCP -LocalPort $Port `
  -Profile Private -RemoteAddress LocalSubnet | Out-Null
Write-Host "Porta $Port liberada para a rede local, só em redes Privadas."

# A regra não vale em rede Pública. Trocar o perfil é decisão de quem usa o PC.
Get-NetConnectionProfile | Where-Object NetworkCategory -eq 'Public' | ForEach-Object {
  Write-Warning "A rede '$($_.Name)' ($($_.InterfaceAlias)) está como Pública, e a regra não vale nela."
  Write-Host 'Se for a sua rede de casa, mude para Privada com:'
  Write-Host "  Set-NetConnectionProfile -InterfaceIndex $($_.InterfaceIndex) -NetworkCategory Private"
}

# No Windows, bloquear ganha de liberar. Cancelar o aviso do firewall cria um bloqueio para o Node.
# No pacote baixado, o Node vem ao lado deste script.
$node = Join-Path $PSScriptRoot 'node.exe'
if (-not (Test-Path $node)) { $node = (Get-Command node -ErrorAction SilentlyContinue).Source }
if ($node) {
  $blocked = Get-NetFirewallApplicationFilter -Program $node -ErrorAction SilentlyContinue |
    Get-NetFirewallRule |
    Where-Object { $_.Enabled -eq 'True' -and $_.Direction -eq 'Inbound' -and $_.Action -eq 'Block' }
  foreach ($rule in $blocked) {
    Write-Warning "A regra '$($rule.DisplayName)' bloqueia o Node (perfil $($rule.Profile)) e ganha desta. Remova-a no Firewall do Windows."
  }
}
