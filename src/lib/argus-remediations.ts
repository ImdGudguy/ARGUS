// Client-side mirror of the agent's fixed remediation allow-list (the server
// can only enqueue these ids; the agent re-validates). Used by the ARGUS
// dashboard's remediation trigger UI.

export type Remediation = {
  id: string;
  label: string;
  desc: string;
  consent: boolean; // requires an explicit on-device Yes/No
};

export const ARGUS_REMEDIATIONS: Remediation[] = [
  { id: 'temp_cleanup', label: 'Temp Cleanup', desc: 'Remove temp files older than 7 days', consent: false },
  { id: 'disk_cleanup', label: 'Disk Cleanup', desc: 'Clear temp files, caches & system junk', consent: true },
  { id: 'dns_flush', label: 'DNS Flush', desc: 'Clear the DNS resolver cache', consent: false },
  { id: 'memory_optimization', label: 'Memory Optimize', desc: 'Trim process working sets', consent: false },
  { id: 'print_spooler_restart', label: 'Spooler Restart', desc: 'Restart the Print Spooler service', consent: true },
  { id: 'teams_cache_cleanup', label: 'Teams Cache', desc: 'Clear Microsoft Teams cache', consent: true },
  { id: 'outlook_cache_cleanup', label: 'Outlook Cache', desc: 'Clear Outlook local cache', consent: true },
  { id: 'outlook_profile_repair', label: 'Outlook Profile', desc: 'Close Outlook & rebuild profile cache', consent: true },
  { id: 'wifi_adapter_reset', label: 'Wi-Fi Reset', desc: 'Disable/re-enable the Wi-Fi adapter', consent: true },
  { id: 'windows_service_restart', label: 'Service Restart', desc: 'Restart a problematic Windows service', consent: true },
  { id: 'file_association_repair', label: 'File Assoc Repair', desc: 'Refresh file-type associations', consent: true },
  { id: 'chrome_forced_restart', label: 'Chrome Restart', desc: 'Force-restart Chrome (closes tabs)', consent: true },
  { id: 'excel_crash_recovery', label: 'Excel Recovery', desc: 'Force-restart Excel (save first)', consent: true },
  { id: 'vpn_reconfiguration', label: 'VPN Reset', desc: 'Restart the VPN connection manager', consent: true },
  { id: 'device_reboot', label: 'Device Reboot', desc: 'Schedule a reboot in 60 seconds', consent: true },
];

export const remediationById = (id: string) => ARGUS_REMEDIATIONS.find((r) => r.id === id);

/** Map a detected issue to the most relevant agent-supported remediation. */
export function issueToActionType(issue: { title?: string; description?: string; category?: string }): string {
  const t = `${issue.title ?? ''} ${issue.description ?? ''} ${issue.category ?? ''}`.toLowerCase();
  if (/(wi-?fi|wireless)/.test(t)) return 'wifi_adapter_reset';
  if (/(dns|latency|network|connectiv|internet)/.test(t)) return 'dns_flush';
  if (/(memory|\bram\b|leak)/.test(t)) return 'memory_optimization';
  if (/(disk|storage|space|\bc:\b|\bdrive\b|capacity)/.test(t)) return 'disk_cleanup';
  if (/(outlook|\bost\b|\bemail\b|\bmail\b)/.test(t)) return 'outlook_cache_cleanup';
  if (/(teams)/.test(t)) return 'teams_cache_cleanup';
  if (/(print|spooler)/.test(t)) return 'print_spooler_restart';
  if (/(chrome|browser)/.test(t)) return 'chrome_forced_restart';
  if (/(excel|spreadsheet)/.test(t)) return 'excel_crash_recovery';
  if (/(service)/.test(t)) return 'windows_service_restart';
  if (/(temp|cache|junk|cleanup)/.test(t)) return 'temp_cleanup';
  return 'temp_cleanup';
}
