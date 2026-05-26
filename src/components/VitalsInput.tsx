import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { VitalSignName } from '@/types';

type Vitals = Partial<Record<VitalSignName, string>>;

interface VitalsInputProps {
  value: Vitals;
  onChange: (value: Vitals) => void;
}

export function VitalsInput({ value, onChange }: VitalsInputProps) {
  const handleChange = (key: VitalSignName, val: string) => {
    const newVal = { ...value, [key]: val };
    
    // Auto-calculate BMI if weight and height are provided (assuming height in cm and weight in kg somewhere, but vitals list didn't have height/weight explicit types. Let's add weight_kg and height_cm to the component logic)
    onChange(newVal);
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
      <div className="space-y-1">
        <Label className="text-xs">BP Systolic (mmHg)</Label>
        <Input 
          type="number" 
          placeholder="e.g. 120" 
          value={value.blood_pressure_systolic || ''} 
          onChange={e => handleChange('blood_pressure_systolic', e.target.value)} 
          className="h-8 text-sm"
        />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">BP Diastolic (mmHg)</Label>
        <Input 
          type="number" 
          placeholder="e.g. 80" 
          value={value.blood_pressure_diastolic || ''} 
          onChange={e => handleChange('blood_pressure_diastolic', e.target.value)}
          className="h-8 text-sm"
        />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Heart Rate (bpm)</Label>
        <Input 
          type="number" 
          placeholder="e.g. 72" 
          value={value.heart_rate || ''} 
          onChange={e => handleChange('heart_rate', e.target.value)}
          className="h-8 text-sm"
        />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Temperature (°C)</Label>
        <Input 
          type="number" 
          step="0.1"
          placeholder="e.g. 36.6" 
          value={value.temperature_c || ''} 
          onChange={e => handleChange('temperature_c', e.target.value)}
          className="h-8 text-sm"
        />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Respiratory Rate</Label>
        <Input 
          type="number" 
          placeholder="e.g. 16" 
          value={value.respiratory_rate || ''} 
          onChange={e => handleChange('respiratory_rate', e.target.value)}
          className="h-8 text-sm"
        />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">SpO2 (%)</Label>
        <Input 
          type="number" 
          placeholder="e.g. 98" 
          value={value.spo2 || ''} 
          onChange={e => handleChange('spo2', e.target.value)}
          className="h-8 text-sm"
        />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">BMI (kg/m²)</Label>
        <Input 
          type="number" 
          step="0.1"
          placeholder="e.g. 22.5" 
          value={value.bmi || ''} 
          onChange={e => handleChange('bmi', e.target.value)}
          className="h-8 text-sm"
        />
      </div>
    </div>
  );
}
