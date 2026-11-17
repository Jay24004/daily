"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton, TableRowSkeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Bot,
  Copy,
  Check,
  ShieldCheck,
  Key,
  Globe,
  Terminal,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { MCP_TOOLS } from "@/lib/mcp/tools";

export function MCPSettingsView() {
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Test console state
  const [selectedTool, setSelectedTool] = useState(MCP_TOOLS[3].name); // get_todays_work
  const [testArgs, setTestArgs] = useState("{}");
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  const [baseUrl, setBaseUrl] = useState("http://localhost:3000");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setBaseUrl(window.location.origin);
    }
  }, []);

  const fetchClients = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/oauth/clients");
      if (res.ok) {
        const data = await res.json();
        setClients(data.clients || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleRevokeClient = async (clientId: string) => {
    if (!confirm("Revoke this MCP client? It will lose access until re-authorized.")) return;
    await fetch(`/api/oauth/clients?clientId=${clientId}`, { method: "DELETE" });
    fetchClients();
  };

  const handleTestTool = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      let parsedArgs = {};
      try {
        parsedArgs = JSON.parse(testArgs);
      } catch {
        setTestResult("Error: Arguments must be valid JSON");
        setTesting(false);
        return;
      }

      // Generate a temporary bearer token for testing via client_credentials or direct API
      const tokenRes = await fetch("/api/oauth/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grant_type: "client_credentials",
          client_id: clients[0]?.clientId || "test_client",
        }),
      });

      let token = "";
      if (tokenRes.ok) {
        const tokenData = await tokenRes.json();
        token = tokenData.access_token;
      }

      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: {
            name: selectedTool,
            arguments: parsedArgs,
          },
        }),
      });

      const data = await res.json();
      setTestResult(JSON.stringify(data, null, 2));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Test call failed";
      setTestResult(`Request failed: ${msg}`);
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-medium text-violet-400">
          <Bot className="h-3.5 w-3.5" />
          <span>Model Context Protocol</span>
        </div>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-zinc-100">
          MCP Server Settings
        </h2>
        <p className="mt-1 text-xs text-zinc-400">
          Endpoint and discovery configurations for Model Context Protocol assistants.
        </p>
      </div>

      {/* Connection Endpoints Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
              <Globe className="h-4 w-4 text-violet-400" /> MCP SSE/HTTP Endpoint
            </span>
            <Badge variant="emerald">Active</Badge>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-zinc-950 p-2.5 font-mono text-xs text-zinc-300 border border-zinc-800">
            <span className="truncate">{baseUrl}/api/mcp</span>
            <button
              onClick={() => handleCopy(`${baseUrl}/api/mcp`, "mcp")}
              className="text-zinc-500 hover:text-zinc-200"
            >
              {copiedKey === "mcp" ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-[11px] text-zinc-500">
            Pass this URL to MCP client agents or Custom GPT Actions for tools invocation.
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-sky-400" /> OpenID Discovery URL
            </span>
            <Badge variant="sky">RFC 8414 / OIDC</Badge>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-zinc-950 p-2.5 font-mono text-xs text-zinc-300 border border-zinc-800">
            <span className="truncate">{baseUrl}/.well-known/openid-configuration</span>
            <button
              onClick={() => handleCopy(`${baseUrl}/.well-known/openid-configuration`, "oidc")}
              className="text-zinc-500 hover:text-zinc-200"
            >
              {copiedKey === "oidc" ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-[11px] text-zinc-500">
            External chatbots use this to automatically discover DCR register, token, and consent endpoints.
          </p>
        </div>
      </div>

      {/* Integration Setup Guide */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-5 space-y-3">
        <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
          <Key className="h-4 w-4 text-amber-400" /> Integration Setup
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-zinc-400">
          <div className="space-y-1.5 rounded-lg border border-zinc-800/80 bg-zinc-900/40 p-3.5">
            <span className="font-semibold text-zinc-200 block">1. Dynamic Client Registration (RFC 7591)</span>
            <p>
              When an MCP client registers, it sends a POST request to <code className="text-zinc-300 bg-zinc-800 px-1 rounded">/api/oauth/register</code> with its redirect URIs. The server automatically issues a unique client ID and credentials.
            </p>
          </div>
          <div className="space-y-1.5 rounded-lg border border-zinc-800/80 bg-zinc-900/40 p-3.5">
            <span className="font-semibold text-zinc-200 block">2. Conversational Tool Capabilities</span>
            <p>
              Chatbots can directly run: <span className="text-amber-300">get_todays_work</span>, <span className="text-sky-300">create_task</span>, <span className="text-emerald-300">update_task</span>, <span className="text-violet-300">manage_subtasks</span>, and <span className="text-rose-300">log_time</span>.
            </p>
          </div>
        </div>
      </div>

      {/* Registered Clients Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
            Registered OAuth Clients ({loading ? "..." : clients.length})
          </h3>
          <Button variant="ghost" size="sm" onClick={fetchClients}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 overflow-hidden">
          {loading ? (
            <div className="divide-y divide-zinc-800/60 p-1">
              {Array.from({ length: 2 }).map((_, i) => (
                <TableRowSkeleton key={i} />
              ))}
            </div>
          ) : clients.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500">
              No external chatbot clients registered yet. When a chatbot connects via DCR, it will appear here.
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/60">
              {clients.map((c) => (
                <div
                  key={c.clientId}
                  className="flex items-center justify-between p-3.5 text-xs hover:bg-zinc-900/40"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-zinc-200">{c.clientName}</span>
                      <Badge variant="outline">{c.scope}</Badge>
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-zinc-500">
                      ID: {c.clientId}
                    </div>
                  </div>

                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleRevokeClient(c.clientId)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Revoke
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tool Test Console */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-zinc-200">
            Tool Test Console
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-zinc-400">Select MCP Tool</label>
            <Select value={selectedTool} onValueChange={setSelectedTool}>
              <SelectTrigger className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-200">
                <SelectValue placeholder="Select tool" />
              </SelectTrigger>
              <SelectContent>
                {MCP_TOOLS.map((t) => (
                  <SelectItem key={t.name} value={t.name}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1 md:col-span-2">
            <label className="text-xs font-medium text-zinc-400">Tool Arguments (JSON)</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={testArgs}
                onChange={(e) => setTestArgs(e.target.value)}
                placeholder='e.g. {"limit": 5}'
                className="h-9 flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs font-mono text-zinc-200 focus:outline-none"
              />
              <Button
                variant="primary"
                size="sm"
                onClick={handleTestTool}
                disabled={testing}
              >
                {testing ? "Calling..." : "Call Tool"}
              </Button>
            </div>
          </div>
        </div>

        {testResult && (
          <div className="mt-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Tool Response:
            </span>
            <pre className="mt-1 max-h-60 overflow-y-auto rounded-lg bg-zinc-950 p-3 font-mono text-xs text-emerald-400 border border-zinc-800">
              {testResult}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
