import React from 'react';

type PrintPrescriptionProps = {
  patientName: string;
  patientMrn: string;
  date: string;
  medications: any[];
  instructions: string;
  doctorName?: string;
  doctorLicense?: string;
};

export const PrintPrescription = React.forwardRef<HTMLDivElement, PrintPrescriptionProps>(
  (props, ref) => {
    return (
      <div ref={ref} className="p-8 max-w-4xl mx-auto bg-white text-black font-sans print:block hidden print-container">
        <div className="text-center border-b-2 border-black pb-4 mb-6">
          <h1 className="text-2xl font-bold uppercase tracking-widest">ClinicFlow Medical Center</h1>
          <p className="text-sm">123 Health Ave, Medical City</p>
          <p className="text-sm">Tel: (555) 123-4567</p>
        </div>

        <div className="flex justify-between border-b border-gray-300 pb-4 mb-6">
          <div>
            <p><span className="font-semibold">Patient:</span> {props.patientName}</p>
            <p><span className="font-semibold">MRN:</span> {props.patientMrn}</p>
          </div>
          <div className="text-right">
            <p><span className="font-semibold">Date:</span> {props.date}</p>
          </div>
        </div>

        <div className="mb-12 min-h-[400px]">
          <h2 className="text-3xl font-serif font-bold italic mb-6">Rx</h2>
          
          <table className="w-full mb-8 text-left">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="py-2">Medication</th>
                <th className="py-2">Dosage</th>
                <th className="py-2">Frequency</th>
                <th className="py-2">Duration</th>
              </tr>
            </thead>
            <tbody>
              {props.medications.map((med, idx) => (
                <tr key={idx} className="border-b border-gray-100">
                  <td className="py-2 font-medium">{med.name}</td>
                  <td className="py-2">{med.dosage}</td>
                  <td className="py-2">{med.frequency}</td>
                  <td className="py-2">{med.duration}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {props.instructions && (
            <div className="mt-8">
              <h3 className="font-semibold mb-2">Instructions:</h3>
              <p className="text-sm whitespace-pre-wrap">{props.instructions}</p>
            </div>
          )}
        </div>

        <div className="flex justify-end mt-16 pt-8">
          <div className="text-center border-t border-black w-64 pt-2">
            <p className="font-semibold">Doctor's Signature</p>
            <p>Dr. {props.doctorName || 'Doctor'}</p>
            <p className="text-sm">License #: {props.doctorLicense || 'XXXXX'}</p>
          </div>
        </div>
      </div>
    );
  }
);
PrintPrescription.displayName = 'PrintPrescription';

export const PrintStyles = () => (
  <style>{`
    @media print {
      body * {
        visibility: hidden;
      }
      .print-container, .print-container * {
        visibility: visible;
      }
      .print-container {
        position: absolute;
        left: 0;
        top: 0;
        width: 100%;
        display: block !important;
      }
    }
  `}</style>
);

type PrintRecordProps = {
  patientName: string;
  patientMrn: string;
  date: string;
  complaint?: string;
  diagnosis?: string;
  treatment?: string;
  notes?: string;
  vitals?: any;
  followUpDate?: string;
  doctorName?: string;
  doctorLicense?: string;
};

export const PrintMedicalRecord = React.forwardRef<HTMLDivElement, PrintRecordProps>(
  (props, ref) => {
    return (
      <div ref={ref} className="p-8 max-w-4xl mx-auto bg-white text-black font-sans print:block hidden print-container">
        <div className="text-center border-b-2 border-black pb-4 mb-6">
          <h1 className="text-2xl font-bold uppercase tracking-widest">ClinicFlow Medical Center</h1>
          <p className="text-sm">123 Health Ave, Medical City</p>
          <p className="text-sm">Tel: (555) 123-4567</p>
        </div>

        <div className="flex justify-between border-b border-gray-300 pb-4 mb-6">
          <div>
            <p><span className="font-semibold">Patient:</span> {props.patientName}</p>
            <p><span className="font-semibold">MRN:</span> {props.patientMrn}</p>
          </div>
          <div className="text-right">
            <p><span className="font-semibold">Date:</span> {props.date}</p>
          </div>
        </div>

        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-6">Medical Record</h2>
          
          {props.vitals && Object.keys(props.vitals).length > 0 && (
            <div className="mb-6 p-4 border border-gray-200 rounded">
              <h3 className="font-semibold mb-2">Vital Signs</h3>
              <div className="grid grid-cols-4 gap-4 text-sm">
                {Object.entries(props.vitals).map(([k, v]) => (
                  v ? <div key={k}><span className="text-gray-600 capitalize">{k.replace(/_/g, ' ')}:</span> {String(v)}</div> : null
                ))}
              </div>
            </div>
          )}

          <div className="space-y-6">
            {props.complaint && (
              <div>
                <h3 className="font-semibold border-b border-gray-200 mb-2">Chief Complaint</h3>
                <p className="text-sm">{props.complaint}</p>
              </div>
            )}
            {props.diagnosis && (
              <div>
                <h3 className="font-semibold border-b border-gray-200 mb-2">Diagnosis</h3>
                <p className="text-sm">{props.diagnosis}</p>
              </div>
            )}
            {props.treatment && (
              <div>
                <h3 className="font-semibold border-b border-gray-200 mb-2">Treatment Plan</h3>
                <p className="text-sm">{props.treatment}</p>
              </div>
            )}
            {props.notes && (
              <div>
                <h3 className="font-semibold border-b border-gray-200 mb-2">Clinical Notes</h3>
                <p className="text-sm">{props.notes}</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-between mt-16 pt-8 border-t border-black">
          <div>
            {props.followUpDate && (
              <p><span className="font-semibold">Follow-up:</span> {props.followUpDate}</p>
            )}
          </div>
          <div className="text-center w-64 pt-2">
            <p className="font-semibold">Doctor's Signature</p>
            <p>Dr. {props.doctorName || 'Doctor'}</p>
            <p className="text-sm">License #: {props.doctorLicense || 'XXXXX'}</p>
          </div>
        </div>
      </div>
    );
  }
);
PrintMedicalRecord.displayName = 'PrintMedicalRecord';
