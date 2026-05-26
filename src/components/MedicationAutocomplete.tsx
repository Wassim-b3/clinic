import { useState } from 'react';
import { Input } from '@/components/ui/input';

const COMMON_MEDICATIONS = [
  'Amoxicillin', 'Azithromycin', 'Ciprofloxacin', 'Doxycycline',
  'Lisinopril', 'Metformin', 'Atorvastatin', 'Amlodipine',
  'Paracetamol', 'Ibuprofen', 'Aspirin', 'Naproxen',
  'Omeprazole', 'Pantoprazole', 'Esomeprazole',
  'Cetirizine', 'Loratadine', 'Fexofenadine',
  'Insulin', 'Glipizide',
  'Albuterol', 'Prednisone', 'Montelukast'
];

interface MedicationAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function MedicationAutocomplete({ value, onChange, placeholder = 'Search medication...', className }: MedicationAutocompleteProps) {
  const [open, setOpen] = useState(false);
  
  const filteredMeds = COMMON_MEDICATIONS.filter(med => 
    med.toLowerCase().includes(value.toLowerCase())
  );

  return (
    <div className={`relative ${className || ''}`}>
      <Input
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 200)}
        placeholder={placeholder}
      />
      {open && value && filteredMeds.length > 0 && (
        <ul className="absolute z-10 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-auto">
          {filteredMeds.map((med, index) => (
            <li
              key={index}
              className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
              onMouseDown={() => {
                onChange(med);
                setOpen(false);
              }}
            >
              {med}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
