import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  Car,
  ChevronDown,
  CirclePlus,
  Edit3,
  Fuel,
  Gauge,
  Plus,
  Save,
  Trash2,
  WalletCards,
  X
} from 'lucide-react';
import { db, deleteVehicleWithEntries } from './db';
import {
  calculateStats,
  enrichEntries,
  todayIsoDate,
  validateFuelEntry,
  validateVehicleDraft
} from './fuelMath';
import type { EnrichedFuelEntry, FuelEntry, FuelEntryDraft, Vehicle, VehicleDraft } from './types';

const blankVehicleDraft: VehicleDraft = {
  name: '',
  plateNumber: '',
  initialOdometerKm: ''
};

const blankFuelDraft = (): FuelEntryDraft => ({
  date: todayIsoDate(),
  odometerKm: '',
  liters: '',
  totalCostCny: ''
});

function formatNumber(value: number, digits = 1) {
  return Number.isFinite(value) ? value.toFixed(digits) : '0.0';
}

function parseNumber(value: string) {
  return Number(value.trim());
}

function App() {
  const vehicles = useLiveQuery(() => db.vehicles.orderBy('updatedAt').reverse().toArray(), [], [] as Vehicle[]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null);
  const [editingEntry, setEditingEntry] = useState<FuelEntry | null>(null);
  const [showQuickVehicleForm, setShowQuickVehicleForm] = useState(false);

  useEffect(() => {
    setEditingEntry(null);
  }, [selectedVehicleId]);

  useEffect(() => {
    if (!vehicles?.length) {
      setSelectedVehicleId(null);
      return;
    }
    if (!selectedVehicleId || !vehicles.some((vehicle) => vehicle.id === selectedVehicleId)) {
      setSelectedVehicleId(vehicles[0].id ?? null);
    }
  }, [selectedVehicleId, vehicles]);

  const selectedVehicle = vehicles?.find((vehicle) => vehicle.id === selectedVehicleId);
  const entries = useLiveQuery(
    () => (selectedVehicleId ? db.fuelEntries.where('vehicleId').equals(selectedVehicleId).toArray() : Promise.resolve([] as FuelEntry[])),
    [selectedVehicleId],
    [] as FuelEntry[]
  );

  const enrichedEntries = useMemo(() => {
    return selectedVehicle ? enrichEntries(selectedVehicle, entries ?? []) : [];
  }, [entries, selectedVehicle]);

  const stats = useMemo(() => calculateStats(enrichedEntries), [enrichedEntries]);

  if (!vehicles) {
    return <main className="app-shell loading">正在打开吃了多少...</main>;
  }

  if (!vehicles.length) {
    return <Onboarding onCreated={(id) => setSelectedVehicleId(id)} />;
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">吃了多少</p>
          <h1>油耗记录</h1>
        </div>
        <div className="vehicle-actions">
          <button
            className="icon-button add-vehicle-button"
            onClick={() => setShowQuickVehicleForm(true)}
            aria-label="新增车辆"
            title="新增车辆"
          >
            <CirclePlus size={18} />
          </button>
          <VehiclePicker
            vehicles={vehicles}
            selectedVehicleId={selectedVehicleId}
            onChange={setSelectedVehicleId}
          />
        </div>
      </header>

      {showQuickVehicleForm ? (
        <section className="panel quick-vehicle-panel">
          <div className="section-title">
            <div>
              <p className="eyebrow">新增车辆</p>
              <h2>给这辆车取个名字</h2>
            </div>
            <button className="icon-button" onClick={() => setShowQuickVehicleForm(false)} aria-label="关闭新增车辆">
              <X size={18} />
            </button>
          </div>
          <VehicleForm
            mode="create"
            submitLabel="创建并切换"
            onCreated={(id) => {
              setShowQuickVehicleForm(false);
              setSelectedVehicleId(id);
            }}
            onCancel={() => setShowQuickVehicleForm(false)}
          />
        </section>
      ) : null}

      {selectedVehicle ? (
        <>
          <QuickVehicleSummary vehicle={selectedVehicle} stats={stats} />
          <FuelEntryPanel
            vehicle={selectedVehicle}
            entries={entries ?? []}
            editingEntry={editingEntry}
            onEditingEntryChange={setEditingEntry}
          />
          <EntryList entries={enrichedEntries} rawEntries={entries ?? []} onEdit={setEditingEntry} />
          <Dashboard stats={stats} entries={enrichedEntries} />
          <VehicleManager
            vehicles={vehicles}
            selectedVehicleId={selectedVehicleId}
            onSelect={setSelectedVehicleId}
          />
        </>
      ) : (
        <section className="empty-state">请选择一辆车</section>
      )}
    </main>
  );
}

function Onboarding({ onCreated }: { onCreated: (id: number) => void }) {
  return (
    <main className="app-shell onboarding">
      <section className="welcome-band">
        <div className="brand-mark">
          <Fuel size={30} />
        </div>
        <p className="eyebrow">吃了多少</p>
        <h1>先放进第一辆车</h1>
        <p>输入满箱基准总里程后，第一条加油记录就能直接算出油耗。</p>
      </section>
      <VehicleForm mode="create" submitLabel="创建车辆" onCreated={onCreated} />
    </main>
  );
}

function VehiclePicker({
  vehicles,
  selectedVehicleId,
  onChange
}: {
  vehicles: Vehicle[];
  selectedVehicleId: number | null;
  onChange: (id: number) => void;
}) {
  return (
    <label className="select-wrap">
      <Car size={17} />
      <select value={selectedVehicleId ?? ''} onChange={(event) => onChange(Number(event.target.value))}>
        {vehicles.map((vehicle) => (
          <option key={vehicle.id} value={vehicle.id}>
            {vehicle.name}
          </option>
        ))}
      </select>
      <ChevronDown size={16} />
    </label>
  );
}

function QuickVehicleSummary({
  vehicle,
  stats
}: {
  vehicle: Vehicle;
  stats: ReturnType<typeof calculateStats>;
}) {
  return (
    <section className="quick-summary">
      <div className="vehicle-hero">
        <div>
          <p className="eyebrow">{vehicle.plateNumber}</p>
          <h2>{vehicle.name}</h2>
        </div>
        <div className="hero-metric">
          <span>{stats.latestConsumptionL100Km === null ? '--' : formatNumber(stats.latestConsumptionL100Km)}</span>
          <small>L/100km 最近</small>
        </div>
      </div>
    </section>
  );
}

function Dashboard({
  stats,
  entries
}: {
  stats: ReturnType<typeof calculateStats>;
  entries: EnrichedFuelEntry[];
}) {
  const chartData = entries.map((entry) => ({
    name: entry.date.slice(5),
    oil: Number(entry.consumptionL100Km.toFixed(2)),
    cost: Number(entry.totalCostCny.toFixed(2))
  }));

  return (
    <section className="dashboard">
      <div className="section-title">
        <div>
          <p className="eyebrow">数据</p>
          <h2>油耗概览</h2>
        </div>
      </div>
      <div className="metric-grid">
        <Metric icon={<Gauge size={18} />} label="累计平均" value={formatNumber(stats.averageConsumptionL100Km)} unit="L/100km" />
        <Metric icon={<WalletCards size={18} />} label="总花费" value={formatNumber(stats.totalCostCny, 0)} unit="元" />
        <Metric icon={<Car size={18} />} label="总里程" value={formatNumber(stats.totalDistanceKm, 0)} unit="km" />
        <Metric icon={<Fuel size={18} />} label="每公里" value={formatNumber(stats.costPerKm, 2)} unit="元/km" />
      </div>

      <div className="chart-band">
        <div className="chart-head">
          <h3>油耗趋势</h3>
          <span>{stats.entryCount} 次</span>
        </div>
        <div className="chart-box">
          {chartData.length ? (
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={chartData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="oilFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0f766e" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0f766e" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#dfe7e3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip />
                <Area type="monotone" dataKey="oil" name="L/100km" stroke="#0f766e" fill="url(#oilFill)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart />
          )}
        </div>
      </div>

      <div className="chart-band">
        <div className="chart-head">
          <h3>费用趋势</h3>
          <span>每次加油</span>
        </div>
        <div className="chart-box short">
          {chartData.length ? (
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={chartData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dfe7e3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip />
                <Bar dataKey="cost" name="元" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart />
          )}
        </div>
      </div>
    </section>
  );
}

function Metric({ icon, label, value, unit }: { icon: ReactNode; label: string; value: string; unit: string }) {
  return (
    <div className="metric">
      <div className="metric-icon">{icon}</div>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{unit}</small>
    </div>
  );
}

function EmptyChart() {
  return <div className="empty-chart">添加加油记录后显示趋势</div>;
}

function FuelEntryPanel({
  vehicle,
  entries,
  editingEntry,
  onEditingEntryChange
}: {
  vehicle: Vehicle;
  entries: FuelEntry[];
  editingEntry: FuelEntry | null;
  onEditingEntryChange: (entry: FuelEntry | null) => void;
}) {
  const [draft, setDraft] = useState<FuelEntryDraft>(blankFuelDraft);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!editingEntry) {
      setDraft(blankFuelDraft());
      return;
    }
    setDraft({
      date: editingEntry.date,
      odometerKm: String(editingEntry.odometerKm),
      liters: String(editingEntry.liters),
      totalCostCny: String(editingEntry.totalCostCny)
    });
  }, [editingEntry]);

  const preview = useMemo(() => {
    const odometerKm = parseNumber(draft.odometerKm);
    const liters = parseNumber(draft.liters);
    const totalCostCny = parseNumber(draft.totalCostCny);
    if (!Number.isFinite(odometerKm) || !Number.isFinite(liters) || !Number.isFinite(totalCostCny) || liters <= 0) {
      return null;
    }
    const otherEntries = entries.filter((entry) => entry.id !== editingEntry?.id);
    const previousEntries = otherEntries.filter((entry) => entry.odometerKm < odometerKm);
    const previousOdometer = previousEntries.length
      ? Math.max(...previousEntries.map((entry) => entry.odometerKm))
      : vehicle.initialOdometerKm;
    const distanceKm = odometerKm - previousOdometer;
    return {
      unitPrice: totalCostCny / liters,
      distanceKm,
      consumption: distanceKm > 0 ? (liters / distanceKm) * 100 : 0
    };
  }, [draft, editingEntry?.id, entries, vehicle.initialOdometerKm]);

  function updateDraft(field: keyof FuelEntryDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
    setError('');
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!vehicle.id) return;

    const candidate = {
      odometerKm: parseNumber(draft.odometerKm),
      liters: parseNumber(draft.liters),
      totalCostCny: parseNumber(draft.totalCostCny)
    };
    const validationError = validateFuelEntry(vehicle, entries, candidate, editingEntry?.id);
    if (!draft.date) {
      setError('请选择加油日期');
      return;
    }
    if (validationError) {
      setError(validationError);
      return;
    }

    const now = new Date().toISOString();
    if (editingEntry?.id) {
      await db.fuelEntries.update(editingEntry.id, {
        date: draft.date,
        ...candidate,
        updatedAt: now
      });
    } else {
      await db.fuelEntries.add({
        vehicleId: vehicle.id,
        date: draft.date,
        ...candidate,
        createdAt: now,
        updatedAt: now
      });
    }

    setDraft(blankFuelDraft());
    onEditingEntryChange(null);
    setError('');
  }

  return (
    <section className="panel fuel-entry-panel">
      <div className="section-title">
        <div>
          <p className="eyebrow">{editingEntry ? '编辑记录' : '新增记录'}</p>
          <h2>{editingEntry ? '修正这一箱' : '刚加完油，记一下'}</h2>
        </div>
        {editingEntry ? (
          <button className="icon-button" onClick={() => { onEditingEntryChange(null); setError(''); }} aria-label="取消编辑">
            <X size={18} />
          </button>
        ) : null}
      </div>

      <form className="form-grid" onSubmit={handleSubmit}>
        <label>
          日期
          <input type="date" value={draft.date} onChange={(event) => updateDraft('date', event.target.value)} />
        </label>
        <label>
          总里程 km
          <input inputMode="decimal" value={draft.odometerKm} onChange={(event) => updateDraft('odometerKm', event.target.value)} placeholder="例如 23580" />
        </label>
        <label>
          升数 L
          <input inputMode="decimal" value={draft.liters} onChange={(event) => updateDraft('liters', event.target.value)} placeholder="例如 42.6" />
        </label>
        <label>
          总金额 元
          <input inputMode="decimal" value={draft.totalCostCny} onChange={(event) => updateDraft('totalCostCny', event.target.value)} placeholder="例如 338.5" />
        </label>

        <div className="preview-row">
          <span>单价 {preview ? formatNumber(preview.unitPrice, 2) : '--'} 元/L</span>
          <span>行驶 {preview && preview.distanceKm > 0 ? formatNumber(preview.distanceKm, 0) : '--'} km</span>
          <span>油耗 {preview && preview.distanceKm > 0 ? formatNumber(preview.consumption) : '--'} L/100km</span>
        </div>

        {error ? <p className="error-text">{error}</p> : null}

        <button className="primary-button" type="submit">
          {editingEntry ? <Save size={18} /> : <Plus size={18} />}
          {editingEntry ? '保存修改' : '保存记录'}
        </button>
      </form>
    </section>
  );
}

function EntryList({
  entries,
  rawEntries,
  onEdit
}: {
  entries: EnrichedFuelEntry[];
  rawEntries: FuelEntry[];
  onEdit: (entry: FuelEntry) => void;
}) {
  async function removeEntry(entry: EnrichedFuelEntry) {
    if (!entry.id) return;
    if (window.confirm('删除这条加油记录？')) {
      await db.fuelEntries.delete(entry.id);
    }
  }

  function editEntry(entry: EnrichedFuelEntry) {
    const raw = rawEntries.find((item) => item.id === entry.id);
    if (raw) {
      onEdit(raw);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  return (
    <section className="panel">
      <div className="section-title">
        <div>
          <p className="eyebrow">记录</p>
          <h2>加油列表</h2>
        </div>
        <span className="muted-count">{entries.length} 条</span>
      </div>

      {entries.length ? (
        <div className="entry-list">
          {[...entries].reverse().map((entry) => (
            <article className="entry-item" key={entry.id}>
              <div>
                <strong>{entry.date}</strong>
                <span>{formatNumber(entry.odometerKm, 0)} km · {formatNumber(entry.liters, 2)} L</span>
                <small>
                  {entry.distanceKm > 0 ? `${formatNumber(entry.consumptionL100Km)} L/100km` : '无有效行驶里程'}
                  {' · '}
                  {formatNumber(entry.totalCostCny, 2)} 元
                </small>
              </div>
              <div className="row-actions">
                <button className="icon-button" onClick={() => editEntry(entry)} aria-label="编辑记录">
                  <Edit3 size={16} />
                </button>
                <button className="icon-button danger" onClick={() => removeEntry(entry)} aria-label="删除记录">
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">还没有加油记录</div>
      )}
    </section>
  );
}

function VehicleManager({
  vehicles,
  selectedVehicleId,
  onSelect
}: {
  vehicles: Vehicle[];
  selectedVehicleId: number | null;
  onSelect: (id: number | null) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

  async function removeVehicle(vehicle: Vehicle) {
    if (!vehicle.id) return;
    if (window.confirm(`删除 ${vehicle.name}？这会一并删除它的所有加油记录。`)) {
      await deleteVehicleWithEntries(vehicle.id);
      if (selectedVehicleId === vehicle.id) onSelect(null);
    }
  }

  return (
    <section className="panel">
      <div className="section-title">
        <div>
          <p className="eyebrow">车库</p>
          <h2>车辆管理</h2>
        </div>
        <button className="ghost-button" onClick={() => { setShowForm(true); setEditingVehicle(null); }}>
          <CirclePlus size={17} />
          新车
        </button>
      </div>

      {showForm || editingVehicle ? (
        <VehicleForm
          mode={editingVehicle ? 'edit' : 'create'}
          vehicle={editingVehicle ?? undefined}
          submitLabel={editingVehicle ? '保存车辆' : '创建车辆'}
          onCreated={(id) => { setShowForm(false); setEditingVehicle(null); onSelect(id); }}
          onSaved={() => { setShowForm(false); setEditingVehicle(null); }}
          onCancel={() => { setShowForm(false); setEditingVehicle(null); }}
        />
      ) : null}

      <div className="vehicle-list">
        {vehicles.map((vehicle) => (
          <article className={`vehicle-row ${vehicle.id === selectedVehicleId ? 'active' : ''}`} key={vehicle.id}>
            <button onClick={() => vehicle.id && onSelect(vehicle.id)}>
              <strong>{vehicle.name}</strong>
              <span>{vehicle.plateNumber} · 基准 {formatNumber(vehicle.initialOdometerKm, 0)} km</span>
            </button>
            <div className="row-actions">
              <button className="icon-button" onClick={() => setEditingVehicle(vehicle)} aria-label="编辑车辆">
                <Edit3 size={16} />
              </button>
              <button className="icon-button danger" onClick={() => removeVehicle(vehicle)} aria-label="删除车辆">
                <Trash2 size={16} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function VehicleForm({
  mode,
  vehicle,
  submitLabel,
  onCreated,
  onSaved,
  onCancel
}: {
  mode: 'create' | 'edit';
  vehicle?: Vehicle;
  submitLabel: string;
  onCreated?: (id: number) => void;
  onSaved?: () => void;
  onCancel?: () => void;
}) {
  const [draft, setDraft] = useState<VehicleDraft>(() => (
    vehicle
      ? {
          name: vehicle.name,
          plateNumber: vehicle.plateNumber,
          initialOdometerKm: String(vehicle.initialOdometerKm)
        }
      : blankVehicleDraft
  ));
  const [error, setError] = useState('');

  useEffect(() => {
    if (vehicle) {
      setDraft({
        name: vehicle.name,
        plateNumber: vehicle.plateNumber,
        initialOdometerKm: String(vehicle.initialOdometerKm)
      });
    }
  }, [vehicle]);

  function updateDraft(field: keyof VehicleDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
    setError('');
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const initialOdometerKm = parseNumber(draft.initialOdometerKm);
    const validationError = validateVehicleDraft(draft.name, draft.plateNumber, initialOdometerKm);
    if (validationError) {
      setError(validationError);
      return;
    }

    const now = new Date().toISOString();
    if (mode === 'edit' && vehicle?.id) {
      const entries = await db.fuelEntries.where('vehicleId').equals(vehicle.id).toArray();
      const firstEntry = entries.reduce<FuelEntry | null>((lowest, entry) => {
        if (!lowest || entry.odometerKm < lowest.odometerKm) return entry;
        return lowest;
      }, null);
      if (firstEntry && initialOdometerKm >= firstEntry.odometerKm) {
        setError('基准里程必须小于该车第一条加油记录');
        return;
      }
      await db.vehicles.update(vehicle.id, {
        name: draft.name.trim(),
        plateNumber: draft.plateNumber.trim(),
        initialOdometerKm,
        updatedAt: now
      });
      onSaved?.();
    } else {
      const id = await db.vehicles.add({
        name: draft.name.trim(),
        plateNumber: draft.plateNumber.trim(),
        initialOdometerKm,
        createdAt: now,
        updatedAt: now
      });
      setDraft(blankVehicleDraft);
      onCreated?.(id);
    }
  }

  return (
    <form className="form-grid vehicle-form" onSubmit={handleSubmit}>
      <label>
        车辆名称
        <input value={draft.name} onChange={(event) => updateDraft('name', event.target.value)} placeholder="例如 家用车" />
      </label>
      <label>
        车牌号
        <input value={draft.plateNumber} onChange={(event) => updateDraft('plateNumber', event.target.value)} placeholder="例如 粤A12345" />
      </label>
      <label className="wide">
        满箱基准总里程 km
        <input inputMode="decimal" value={draft.initialOdometerKm} onChange={(event) => updateDraft('initialOdometerKm', event.target.value)} placeholder="例如 21000" />
      </label>
      {error ? <p className="error-text">{error}</p> : null}
      <div className="button-row">
        {onCancel ? (
          <button className="secondary-button" type="button" onClick={onCancel}>
            取消
          </button>
        ) : null}
        <button className="primary-button" type="submit">
          <Save size={18} />
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

export default App;
