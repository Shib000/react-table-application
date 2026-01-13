import { useState, useEffect, useRef } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { InputNumber } from 'primereact/inputnumber';
import { OverlayPanel } from 'primereact/overlaypanel';
import 'primereact/resources/themes/lara-light-blue/theme.css';
import 'primereact/resources/primereact.min.css';
import 'primeicons/primeicons.css';
import type { Artwork, ApiResponse } from './types';
import './App.css';

function App() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(false);
  const [first, setFirst] = useState(0);
  const [rows, setRows] = useState(12);
  const [totalRecords, setTotalRecords] = useState(0);
  const [selectedRows, setSelectedRows] = useState<Artwork[]>([]);
  const [selectedRowIds, setSelectedRowIds] = useState<Set<number>>(new Set());
  const [showOverlay, setShowOverlay] = useState(false);
  const [selectCount, setSelectCount] = useState<number | null>(null);
  const overlayPanelRef = useRef<OverlayPanel>(null);

  const fetchArtworks = async (page: number) => {
    setLoading(true);
    try {
      const response = await fetch(`https://api.artic.edu/api/v1/artworks?page=${page}`);
      const data: ApiResponse = await response.json();
      setArtworks(data.data);
      setTotalRecords(data.pagination.total);
    } catch (error) {
      console.error('Error fetching artworks:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const currentPage = Math.floor(first / rows) + 1;
    fetchArtworks(currentPage);
  }, [first, rows]);

  // Update selectedRows based on selectedRowIds when artworks change
  useEffect(() => {
    const selected = artworks.filter(artwork => selectedRowIds.has(artwork.id));
    setSelectedRows(selected);
  }, [artworks, selectedRowIds]);

  const onPage = (event: any) => {
    setFirst(event.first);
    setRows(event.rows);
  };

  const onSelectionChange = (e: any) => {
    const selected = e.value as Artwork[];
    setSelectedRows(selected);

    // Update selectedRowIds based on current page selection
    const currentPageIds = new Set(artworks.map(a => a.id));
    const newSelectedIds = new Set(selectedRowIds);

    // Remove all current page IDs first
    currentPageIds.forEach(id => newSelectedIds.delete(id));

    // Add newly selected IDs from current page
    selected.forEach(artwork => newSelectedIds.add(artwork.id));

    setSelectedRowIds(newSelectedIds);
  };

  const handleCustomRowSelection = () => {
    if (!selectCount || selectCount <= 0) {
      alert('Please enter a valid number');
      return;
    }

    const currentSelectedCount = selectedRowIds.size;
    const targetCount = selectCount;
    const newSelectedIds = new Set(selectedRowIds);

    if (targetCount <= currentSelectedCount) {
      // If target is less than current selection, clear all and select from current page
      newSelectedIds.clear();
      const itemsToSelect = Math.min(targetCount, artworks.length);
      for (let i = 0; i < itemsToSelect; i++) {
        newSelectedIds.add(artworks[i].id);
      }
    } else {
      // Need to select more rows - only from current page (do NOT pre-fetch other pages)
      const additionalNeeded = targetCount - currentSelectedCount;
      let addedCount = 0;
      
      // Select unselected items from current page only
      for (const artwork of artworks) {
        if (!newSelectedIds.has(artwork.id) && addedCount < additionalNeeded) {
          newSelectedIds.add(artwork.id);
          addedCount++;
        }
        if (addedCount >= additionalNeeded) break;
      }
    }

    setSelectedRowIds(newSelectedIds);
    setShowOverlay(false);
    setSelectCount(null);
    overlayPanelRef.current?.hide();
  };

  const toggleOverlay = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (showOverlay) {
      overlayPanelRef.current?.hide();
      setShowOverlay(false);
    } else {
      overlayPanelRef.current?.toggle(event);
      setShowOverlay(true);
    }
  };

  return (
    <div className="app-container">
      <div className="app-header">
        <h1>Art Institute of Chicago - Artworks</h1>
        <div className="header-actions">
          <span className="selected-count">
            Selected: {selectedRowIds.size}
          </span>
          <Button
            label="Custom Selection"
            icon="pi pi-check-square"
            onClick={toggleOverlay}
          />
        </div>
      </div>

      <DataTable
        value={artworks}
        loading={loading}
        paginator
        lazy
        rows={rows}
        first={first}
        totalRecords={totalRecords}
        onPage={onPage}
        selection={selectedRows}
        onSelectionChange={onSelectionChange}
        dataKey="id"
        selectAll
        selectionMode="checkbox"
        emptyMessage="No artworks found."
        className="artworks-table"
      >
        <Column selectionMode="multiple" headerStyle={{ width: '3rem' }} />
        <Column field="title" header="Title" sortable />
        <Column field="place_of_origin" header="Place of Origin" sortable />
        <Column field="artist_display" header="Artist Display" sortable />
        <Column field="inscriptions" header="Inscriptions" sortable />
        <Column field="date_start" header="Date Start" sortable />
        <Column field="date_end" header="Date End" sortable />
      </DataTable>

      <OverlayPanel ref={overlayPanelRef} dismissable>
        <div className="overlay-content">
          <h3>Custom Row Selection</h3>
          <p>Enter the number of rows you want to select:</p>
          <InputNumber
            value={selectCount}
            onValueChange={(e) => setSelectCount(e.value ?? null)}
            min={0}
            max={totalRecords}
            placeholder="Enter number"
            className="select-count-input"
          />
          <div className="overlay-actions">
            <Button
              label="Apply"
              icon="pi pi-check"
              onClick={handleCustomRowSelection}
              className="apply-button"
            />
            <Button
              label="Cancel"
              icon="pi pi-times"
              onClick={() => {
                setShowOverlay(false);
                overlayPanelRef.current?.hide();
              }}
              severity="secondary"
            />
          </div>
        </div>
      </OverlayPanel>
    </div>
  );
}

export default App;
