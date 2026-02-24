"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { Settings, CheckCircle, XCircle, Save, Eye, EyeOff } from "lucide-react";
import type { ConfigStatus } from "@/types/api";

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [showSecrets, setShowSecrets] = useState(false);
  const [formData, setFormData] = useState({
    CAIS_EOP_CLIENT_ID: "",
    CAIS_EOP_CLIENT_SECRET: "",
    CAIS_EOP_ORGANIZATION_GUID: "",
    CAIS_EOP_USER_GUID: "",
    TED_API_KEY: "",
  });

  const { data: config, isLoading } = useQuery<ConfigStatus>({
    queryKey: ["config"],
    queryFn: () => fetch("/api/config").then((r) => r.json()),
  });

  const saveMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      // Filter out empty fields — server also rejects them,
      // but this avoids a round-trip when nothing changed.
      const payload: Record<string, string> = {};
      for (const [key, value] of Object.entries(data)) {
        if (value.trim()) payload[key] = value.trim();
      }
      if (Object.keys(payload).length === 0) {
        throw new Error("Please fill in at least one field to update");
      }
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to save settings");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["config"] });
      // Clear the form after successful save
      setFormData({
        CAIS_EOP_CLIENT_ID: "",
        CAIS_EOP_CLIENT_SECRET: "",
        CAIS_EOP_ORGANIZATION_GUID: "",
        CAIS_EOP_USER_GUID: "",
        TED_API_KEY: "",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  const handleChange = (key: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const envVars = [
    {
      key: "CAIS_EOP_CLIENT_ID" as const,
      label: "Client ID",
      configured: config?.hasClientId ?? false,
      isSecret: false,
      category: "CAIS-EOP",
    },
    {
      key: "CAIS_EOP_CLIENT_SECRET" as const,
      label: "Client Secret",
      configured: config?.hasClientSecret ?? false,
      isSecret: true,
      category: "CAIS-EOP",
    },
    {
      key: "CAIS_EOP_ORGANIZATION_GUID" as const,
      label: "Organization GUID",
      configured: config?.hasOrgGuid ?? false,
      isSecret: false,
      category: "CAIS-EOP",
    },
    {
      key: "CAIS_EOP_USER_GUID" as const,
      label: "User GUID",
      configured: config?.hasUserGuid ?? false,
      isSecret: false,
      category: "CAIS-EOP",
    },
    {
      key: "TED_API_KEY" as const,
      label: "TED API Key",
      configured: config?.hasTedApiKey ?? false,
      isSecret: true,
      category: "TED",
    },
  ];

  const caisFields = envVars.filter((v) => v.category === "CAIS-EOP");
  const tedFields = envVars.filter((v) => v.category === "TED");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="mt-1 text-muted-foreground">
          Configure API credentials for CAIS-EOP and TED platforms
        </p>
      </div>

      {saveMutation.isSuccess && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <div>
            <strong>Settings saved successfully!</strong>
            <p className="text-sm mt-1">
              Please restart the development server for changes to take effect:
              <code className="ml-2 px-2 py-1 bg-muted rounded">npm run dev</code>
            </p>
          </div>
        </Alert>
      )}

      {saveMutation.isError && (
        <Alert variant="destructive">
          <XCircle className="h-4 w-4" />
          <div>
            <strong>Error saving settings</strong>
            <p className="text-sm">{saveMutation.error?.message}</p>
          </div>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            API Configuration
          </CardTitle>
          <CardDescription>
            Current Status: {isLoading ? (
              <Badge variant="outline">Checking...</Badge>
            ) : config?.configured ? (
              <Badge variant="default">CAIS-EOP Configured</Badge>
            ) : (
              <Badge variant="destructive">Not Configured</Badge>
            )}
            {config?.hasTedApiKey && (
              <Badge variant="default" className="ml-2">TED Configured</Badge>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* CAIS-EOP Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">CAIS-EOP Credentials</h3>
                <p className="text-sm text-muted-foreground">
                  Base URL: <code className="bg-muted px-1 rounded">https://testeop.uslugi.io</code>
                </p>
              </div>
              
              {caisFields.map((field) => (
                <div key={field.key} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={field.key}>
                      {field.label}
                      {field.configured && (
                        <CheckCircle className="inline h-4 w-4 ml-2 text-green-600" />
                      )}
                    </Label>
                    <span className="text-xs text-muted-foreground font-mono">
                      {field.key}
                    </span>
                  </div>
                  <Input
                    id={field.key}
                    type={field.isSecret && !showSecrets ? "password" : "text"}
                    placeholder={
                      field.configured
                        ? `Current ${field.label} is set (enter new value to update)`
                        : `Enter ${field.label}`
                    }
                    value={formData[field.key]}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                  />
                </div>
              ))}
            </div>

            {/* TED Section */}
            <div className="space-y-4 pt-4 border-t">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">TED API Credentials</h3>
                  <p className="text-sm text-muted-foreground">
                    Required for validation and visualisation features
                  </p>
                </div>
              </div>
              
              {tedFields.map((field) => (
                <div key={field.key} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={field.key}>
                      {field.label}
                      {field.configured && (
                        <CheckCircle className="inline h-4 w-4 ml-2 text-green-600" />
                      )}
                    </Label>
                    <span className="text-xs text-muted-foreground font-mono">
                      {field.key}
                    </span>
                  </div>
                  <Input
                    id={field.key}
                    type={field.isSecret && !showSecrets ? "password" : "text"}
                    placeholder={
                      field.configured
                        ? "Current API key is set (enter new value to update)"
                        : "Enter TED API key"
                    }
                    value={formData[field.key]}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                  />
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowSecrets(!showSecrets)}
              >
                {showSecrets ? (
                  <>
                    <EyeOff className="h-4 w-4 mr-2" />
                    Hide Secrets
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4 mr-2" />
                    Show Secrets
                  </>
                )}
              </Button>
              
              <Button type="submit" disabled={saveMutation.isPending}>
                <Save className="h-4 w-4 mr-2" />
                {saveMutation.isPending ? "Saving..." : "Save Settings"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Environment Information</CardTitle>
          <CardDescription>Available CAIS-EOP API environments</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="rounded-md border p-3">
              <p className="font-medium">Development</p>
              <p className="text-xs text-muted-foreground mt-1">
                deveop.uslugi.io
              </p>
              <Badge variant="outline" className="mt-2">
                Unstable
              </Badge>
            </div>
            <div className="rounded-md border border-primary p-3">
              <p className="font-medium">Test (Current)</p>
              <p className="text-xs text-muted-foreground mt-1">
                testeop.uslugi.io
              </p>
              <Badge variant="default" className="mt-2">
                Stable
              </Badge>
            </div>
            <div className="rounded-md border p-3">
              <p className="font-medium">Production</p>
              <p className="text-xs text-muted-foreground mt-1">
                eop.egov.bg
              </p>
              <Badge variant="secondary" className="mt-2">
                Live
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>How to Get Credentials</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div>
            <h4 className="font-medium mb-2">CAIS-EOP Credentials:</h4>
            <ol className="ml-4 list-decimal space-y-1 text-muted-foreground">
              <li>Register your organization at <a href="https://testeop.uslugi.io" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">testeop.uslugi.io</a></li>
              <li>Contact CAIS-EOP support to request API access</li>
              <li>Receive your Client ID, Client Secret, Organization GUID, and User GUID</li>
              <li>Enter the credentials in the form above</li>
            </ol>
          </div>
          <div>
            <h4 className="font-medium mb-2">TED API Key:</h4>
            <ol className="ml-4 list-decimal space-y-1 text-muted-foreground">
              <li>Visit <a href="https://ted.europa.eu/api/documentation/index.html" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">TED API Documentation</a></li>
              <li>Request an API key through their registration process</li>
              <li>Note: TED API v3 only supports validation and visualisation, not search</li>
            </ol>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
