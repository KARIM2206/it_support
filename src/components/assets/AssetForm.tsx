"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createAssetAction, updateAssetAction } from "@/server/assets/actions";
import {
  Button,
  Card,
  FieldError,
  Input,
  Label,
  Select,
} from "@/components/ui/primitives";
import { Collapse } from "@/components/motion/Collapse";
import { SuccessCheck } from "@/components/motion/SuccessCheck";
import { useToast } from "@/components/motion/Toaster";
import { COMPUTE_ASSET_TYPES } from "@/validation/asset";

export interface AssetFormInitialData {
  id: string;
  assetTag: string;
  name: string;
  type: string;
  manufacturer: string | null;
  model: string | null;
  serial: string;
  osName: string | null;
  osVersion: string | null;
  cpu: string | null;
  ramGb: number | null;
  storageGb: number | null;
  ipAddress: string | null;
  macAddress: string | null;
  assignedToId: string | null;
  departmentId: string | null;
  location: string | null;
  purchaseDate: string | null;
  warrantyEnd: string | null;
  status: string;
}

export function AssetForm({
  initial,
  departments,
  users,
}: {
  initial?: AssetFormInitialData;
  departments: Array<{ id: string; name: string }>;
  users: Array<{ id: string; name: string; email: string }>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const [assetTag, setAssetTag] = useState(initial?.assetTag ?? "IT-LAP-0009");
  const [name, setName] = useState(initial?.name ?? "");
  const [type, setType] = useState(initial?.type ?? "LAPTOP");
  const [manufacturer, setManufacturer] = useState(initial?.manufacturer ?? "");
  const [model, setModel] = useState(initial?.model ?? "");
  const [serial, setSerial] = useState(initial?.serial ?? "");
  const [osName, setOsName] = useState(initial?.osName ?? "Windows 11 Pro");
  const [osVersion, setOsVersion] = useState(initial?.osVersion ?? "24H2");
  const [cpu, setCpu] = useState(initial?.cpu ?? "");
  const [ramGb, setRamGb] = useState(
    initial?.ramGb !== null && initial?.ramGb !== undefined
      ? String(initial.ramGb)
      : ""
  );
  const [storageGb, setStorageGb] = useState(
    initial?.storageGb !== null && initial?.storageGb !== undefined
      ? String(initial.storageGb)
      : ""
  );
  const [ipAddress, setIpAddress] = useState(initial?.ipAddress ?? "");
  const [macAddress, setMacAddress] = useState(initial?.macAddress ?? "");
  const [assignedToId, setAssignedToId] = useState(
    initial?.assignedToId ?? ""
  );
  const [departmentId, setDepartmentId] = useState(
    initial?.departmentId ?? ""
  );
  const [location, setLocation] = useState(initial?.location ?? "");
  const [purchaseDate, setPurchaseDate] = useState(
    initial?.purchaseDate ?? ""
  );
  const [warrantyEnd, setWarrantyEnd] = useState(initial?.warrantyEnd ?? "");
  const [status, setStatus] = useState(initial?.status ?? "ACTIVE");

  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [saved, setSaved] = useState(false);

  const isCompute = COMPUTE_ASSET_TYPES.has(type);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const payload = {
      assetTag,
      name,
      type,
      manufacturer,
      model,
      serial,
      osName,
      osVersion,
      cpu,
      ramGb,
      storageGb,
      ipAddress,
      macAddress,
      assignedToId,
      departmentId,
      location,
      purchaseDate,
      warrantyEnd,
      status,
    };

    startTransition(async () => {
      const res = initial
        ? await updateAssetAction(initial.id, payload)
        : await createAssetAction(payload);

      if (!res.ok) {
        setError(res.error);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        return;
      }

      setSaved(true);
      toast(initial ? "Asset updated." : "Asset registered.", "success");
      window.setTimeout(() => {
        router.push(`/assets/${res.data.id}`);
      }, 300);
    });
  };

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="asset-tag">Asset Tag</Label>
            <Input
              id="asset-tag"
              value={assetTag}
              onChange={(e) => setAssetTag(e.target.value)}
              placeholder="IT-LAP-0009"
              className="mt-1 font-mono"
            />
            <FieldError message={fieldErrors.assetTag?.[0]} />
          </div>
          <div>
            <Label htmlFor="asset-name">Hostname / Asset Name</Label>
            <Input
              id="asset-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="FIN-WS-03"
              className="mt-1"
            />
            <FieldError message={fieldErrors.name?.[0]} />
          </div>
          <div>
            <Label htmlFor="asset-type">Device Type</Label>
            <Select
              id="asset-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="mt-1"
            >
              <option value="LAPTOP">Laptop</option>
              <option value="DESKTOP">Desktop</option>
              <option value="PRINTER">Printer</option>
              <option value="SWITCH">Network Switch</option>
              <option value="ROUTER">Router / Firewall</option>
              <option value="AP">Wireless Access Point</option>
              <option value="PHONE">IP Phone</option>
              <option value="OTHER">Other Equipment</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="asset-mfr">Manufacturer</Label>
            <Input
              id="asset-mfr"
              value={manufacturer}
              onChange={(e) => setManufacturer(e.target.value)}
              placeholder="Dell, Lenovo, HP, Cisco..."
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="asset-model">Model</Label>
            <Input
              id="asset-model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Latitude 5440"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="asset-serial">Serial Number (unique)</Label>
            <Input
              id="asset-serial"
              value={serial}
              onChange={(e) => setSerial(e.target.value)}
              placeholder="DL5440-EG-1099"
              className="mt-1 font-mono"
            />
            <FieldError message={fieldErrors.serial?.[0]} />
          </div>
        </div>

        <Collapse open={isCompute}>
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 sm:grid-cols-5 dark:border-zinc-800 dark:bg-zinc-800/40">
            <div>
              <Label htmlFor="asset-os">Operating System</Label>
              <Input
                id="asset-os"
                value={osName}
                onChange={(e) => setOsName(e.target.value)}
                placeholder="Windows 11 Pro"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="asset-osv">OS Version</Label>
              <Input
                id="asset-osv"
                value={osVersion}
                onChange={(e) => setOsVersion(e.target.value)}
                placeholder="24H2"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="asset-cpu">CPU</Label>
              <Input
                id="asset-cpu"
                value={cpu}
                onChange={(e) => setCpu(e.target.value)}
                placeholder="Core i5-1345U"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="asset-ram">RAM (GB)</Label>
              <Input
                id="asset-ram"
                type="number"
                value={ramGb}
                onChange={(e) => setRamGb(e.target.value)}
                placeholder="16"
                className="mt-1"
              />
              <FieldError message={fieldErrors.ramGb?.[0]} />
            </div>
            <div>
              <Label htmlFor="asset-storage">Storage (GB)</Label>
              <Input
                id="asset-storage"
                type="number"
                value={storageGb}
                onChange={(e) => setStorageGb(e.target.value)}
                placeholder="512"
                className="mt-1"
              />
              <FieldError message={fieldErrors.storageGb?.[0]} />
            </div>
          </div>
        </Collapse>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="asset-ip">IPv4 Address</Label>
            <Input
              id="asset-ip"
              value={ipAddress}
              onChange={(e) => setIpAddress(e.target.value)}
              placeholder="10.10.20.115"
              className="mt-1 font-mono"
            />
            <FieldError message={fieldErrors.ipAddress?.[0]} />
          </div>
          <div>
            <Label htmlFor="asset-mac">MAC Address (auto-normalized)</Label>
            <Input
              id="asset-mac"
              value={macAddress}
              onChange={(e) => setMacAddress(e.target.value)}
              placeholder="00:1A:2B:3C:4D:5E or aa-bb-cc..."
              className="mt-1 font-mono"
            />
            <FieldError message={fieldErrors.macAddress?.[0]} />
          </div>
          <div>
            <Label htmlFor="asset-status">Operational Status</Label>
            <Select
              id="asset-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1"
            >
              <option value="ACTIVE">Active</option>
              <option value="UNDER_MAINTENANCE">Under Maintenance</option>
              <option value="RETIRED">Retired</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="asset-user">Assigned Employee</Label>
            <Select
              id="asset-user"
              value={assignedToId}
              onChange={(e) => setAssignedToId(e.target.value)}
              className="mt-1"
            >
              <option value="">Unassigned / Shared</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="asset-dept">Department</Label>
            <Select
              id="asset-dept"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="mt-1"
            >
              <option value="">None</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="asset-loc">Location</Label>
            <Input
              id="asset-loc"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Cairo HQ · Floor 3 · Desk 15"
              className="mt-1"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="asset-purchase">Purchase Date</Label>
            <Input
              id="asset-purchase"
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="asset-warranty">Warranty Expiration Date</Label>
            <Input
              id="asset-warranty"
              type="date"
              value={warrantyEnd}
              onChange={(e) => setWarrantyEnd(e.target.value)}
              className="mt-1"
            />
            <FieldError message={fieldErrors.warrantyEnd?.[0]} />
          </div>
        </div>

        <Collapse open={Boolean(error)}>
          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
            >
              {error}
            </p>
          ) : null}
        </Collapse>

        <div className="flex items-center justify-between pt-2">
          <div>{saved ? <SuccessCheck label="Asset saved" /> : null}</div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
            <Button type="submit" loading={isPending}>
              {initial ? "Save Changes" : "Register Asset"}
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
}
