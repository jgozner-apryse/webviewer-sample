import './App.css';
import { useEffect, useRef, useState } from 'react';
import WebViewer from '@pdftron/webviewer';

function App() {
  const viewer = useRef(null);
  const wvInstance = useRef(null);

  let selectedAttachment = null;
  const editButtonDataElement = 'customXLSXEditButton';

  const addFileAttachmentFromURL = async (fileUrl, filename) => {
    try {
      const { Annotations } = wvInstance.current.Core;

      // Fetch file from URL
      const response = await fetch(fileUrl);

      if (!response.ok) {
        throw new Error(`Failed to fetch file: ${response.status}`);
      }

      const fileData = await response.blob();

      const doc = wvInstance.current.Core.documentViewer.getDocument();
      const pageNumber = 1;
      const pageInfo = doc.getPageInfo(pageNumber);

      const attachment = new Annotations.FileAttachmentAnnotation();

      attachment.PageNumber = pageNumber;
      attachment.X = (pageInfo.width / 2) - 12;
      attachment.Y = (pageInfo.height / 2) - 12;
      attachment.Width = 24;
      attachment.Height = 24;

      // Set attachment data
      // Convert Blob to ArrayBuffer
      const arrayBuffer = await fileData.arrayBuffer();

      // Embed attachment
      await attachment.setFileData(
        arrayBuffer,
        fileData.type || 'application/octet-stream',
        filename
      );

      // Add annotation
      wvInstance.current.Core.annotationManager.addAnnotation(attachment);
      wvInstance.current.Core.annotationManager.redrawAnnotation(attachment);

      console.log('File attachment added successfully');

    } catch (error) {
      console.error('Error adding file attachment:', error);
    }
  };

  useEffect(() => {
    WebViewer(
      {
        path: '/webviewer/lib',
        initialDoc: '/files/WebviewerDemoDoc.pdf',
        licenseKey: "demo:1688745488452:7c640dad0300000000ff98c75e9e3a6477a0d966fddd63ac8543da906b",
        fullAPI: true
      },
      viewer.current,
    ).then((instance) => {
      wvInstance.current = instance;

      const { annotationManager, Annotations } = instance.Core;

      instance.UI.annotationPopup.add({
        type: 'actionButton',
        img: 'icon-tool-pen-line',
        title: 'Edit',
        dataElement: editButtonDataElement,
        onClick: async () => {
          if (!selectedAttachment) return;

          try {
            // Retrieve attachment binary data
            const fileData = await selectedAttachment.getFileData();

            // Retrieve attachment metadata
            const metadata = selectedAttachment.getFileMetadata();

            const filename = metadata.filename || 'attachment';
            const mimeType = metadata.mimeType || fileData.type || '';

            console.log('Filename:', filename);
            console.log('MIME type:', mimeType);
            console.log('File data:', fileData);
            console.log(filename.includes('.xlsx') || filename.includes('.xls') ? true : false)
            // Open attachment in the existing WebViewer
            await instance.UI.loadDocument(fileData, {
              filename: filename,
              initialMode: filename.includes('.xlsx') || filename.includes('.xls') ? WebViewer.Modes.SPREADSHEET_EDITOR : WebViewer.Modes.DEFAULT
            });

          } catch (error) {
            console.error('Unable to open attachment:', error);
          }
        }
      });

      annotationManager.addEventListener('annotationSelected', annotations => {
        selectedAttachment = annotations.find(annotation => annotation instanceof Annotations.FileAttachmentAnnotation) || null;
        if (selectedAttachment) {
          instance.UI.enableElements([editButtonDataElement]);
        } else {
          instance.UI.disableElements([editButtonDataElement]);
        }
      });

      instance.Core.documentViewer.addEventListener('documentLoaded', () => {
        const doc = instance.Core.documentViewer.getDocument();

        // Check if the loaded document is a PDF
        const filename = doc.getFilename();

        if (filename.toLowerCase().endsWith('.pdf')) {
          addFileAttachmentFromURL('/files/invoice.xlsx', 'invoice.xlsx');
        }
      });


    });
  }, []);

  return (
    <div className="App">
      <div className="webviewer" ref={viewer}></div>
    </div>
  );
}

export default App;
