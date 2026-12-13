import React from 'react';
import { profileData } from '../../data/profile';
import { PdfViewerModal } from '../ui/PdfViewerModal';

interface ResumeViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ResumeViewerModal: React.FC<ResumeViewerModalProps> = ({ isOpen, onClose }) => {
  return (
    <PdfViewerModal
      isOpen={isOpen}
      onClose={onClose}
      pdfUrl={profileData.resumeUrl}
      downloadFilename="Venkatesh_CL_RESUME.pdf"
      title={`${profileData.name} — Resume`}
      subtitle="Robotics & Automation Engineer • PDF Preview"
      footerLabel="Official Resume • Verified Academic & Engineering Credentials"
      downloadLabel="Download Resume PDF"
    />
  );
};
