import React, { useState, useMemo } from 'react';

export default function DataTable({ 
  data = [], 
  columns = [], 
  searchPlaceholder = "Search entries...", 
  onRowClick = null,
  initialSort = { key: '', direction: 'asc' }
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortConfig, setSortConfig] = useState(initialSort);

  // Reset pagination on search
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (e) => {
    setPageSize(Number(e.target.value));
    setCurrentPage(1);
  };

  const handleSort = (key) => {
    if (!key) return;
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // 1. Filtering
  const filteredData = useMemo(() => {
    if (!searchQuery) return data;
    
    return data.filter(row => {
      return columns.some(col => {
        // Resolve nested values if any (e.g. customer.name)
        let val = '';
        if (typeof col.accessor === 'function') {
          val = col.accessor(row);
        } else if (col.accessor.includes('.')) {
          const parts = col.accessor.split('.');
          let temp = row;
          for (const p of parts) {
            temp = temp ? temp[p] : '';
          }
          val = temp;
        } else {
          val = row[col.accessor];
        }

        if (val === null || val === undefined) return false;
        return String(val).toLowerCase().includes(searchQuery.toLowerCase());
      });
    });
  }, [data, searchQuery, columns]);

  // 2. Sorting
  const sortedData = useMemo(() => {
    if (!sortConfig.key) return filteredData;

    return [...filteredData].sort((a, b) => {
      let aVal = '';
      let bVal = '';

      const col = columns.find(c => c.accessor === sortConfig.key || c.header === sortConfig.key);
      if (col && typeof col.accessor === 'function') {
        aVal = col.accessor(a);
        bVal = col.accessor(b);
      } else {
        const key = sortConfig.key;
        if (key.includes('.')) {
          const parts = key.split('.');
          let tempA = a, tempB = b;
          for (const p of parts) {
            tempA = tempA ? tempA[p] : '';
            tempB = tempB ? tempB[p] : '';
          }
          aVal = tempA;
          bVal = tempB;
        } else {
          aVal = a[key];
          bVal = b[key];
        }
      }

      if (aVal === null || aVal === undefined) aVal = '';
      if (bVal === null || bVal === undefined) bVal = '';

      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
      }

      return sortConfig.direction === 'asc'
        ? String(aVal).localeCompare(String(bVal))
        : String(bVal).localeCompare(String(aVal));
    });
  }, [filteredData, sortConfig, columns]);

  // 3. Pagination
  const totalEntries = sortedData.length;
  const totalPages = Math.ceil(totalEntries / pageSize) || 1;
  
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize]);

  const startIndex = totalEntries === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, totalEntries);

  return (
    <div className="datatable-container" style={{ width: '100%' }}>
      {/* DataTable Control Header */}
      <div className="datatable-controls" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1.5rem 1.5rem 1rem 1.5rem',
        gap: '1rem',
        flexWrap: 'wrap'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
          <span>Show</span>
          <select 
            value={pageSize} 
            onChange={handlePageSizeChange}
            style={{ width: '70px', padding: '0.4rem', borderRadius: '6px' }}
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <span>entries</span>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
          <span>Search:</span>
          <input 
            type="search" 
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder={searchPlaceholder}
            style={{ width: '220px', padding: '0.45rem 0.75rem', borderRadius: '6px' }}
          />
        </div>
      </div>

      {/* Table grid */}
      <div style={{ overflowX: 'auto', borderTop: '1px solid var(--card-border)', borderBottom: '1px solid var(--card-border)' }}>
        <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead style={{ backgroundColor: 'var(--table-header)' }}>
            <tr>
              {columns.map((col, index) => {
                const isSortable = col.sortable !== false;
                const isCurrentSort = sortConfig.key === (typeof col.accessor === 'string' ? col.accessor : col.header);
                
                return (
                  <th 
                    key={index}
                    onClick={() => isSortable && handleSort(typeof col.accessor === 'string' ? col.accessor : col.header)}
                    style={{
                      cursor: isSortable ? 'pointer' : 'default',
                      padding: '1rem 1.5rem',
                      textAlign: 'left',
                      fontSize: '0.85rem',
                      fontWeight: '700',
                      color: 'var(--text-muted)',
                      userSelect: 'none',
                      borderBottom: '2px solid var(--card-border)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <span>{col.header}</span>
                      {isSortable && (
                        <span style={{ fontSize: '0.75rem', opacity: isCurrentSort ? 1 : 0.3 }}>
                          {isCurrentSort ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {paginatedData.map((row, rowIndex) => (
              <tr 
                key={rowIndex}
                onClick={() => onRowClick && onRowClick(row)}
                style={{
                  cursor: onRowClick ? 'pointer' : 'default',
                  borderBottom: '1px solid var(--card-border)',
                  backgroundColor: rowIndex % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
                  transition: 'background-color 0.2s'
                }}
                className="datatable-row"
              >
                {columns.map((col, colIndex) => {
                  let cellVal = '';
                  if (col.render) {
                    cellVal = col.render(row);
                  } else if (typeof col.accessor === 'function') {
                    cellVal = col.accessor(row);
                  } else if (col.accessor.includes('.')) {
                    const parts = col.accessor.split('.');
                    let temp = row;
                    for (const p of parts) {
                      temp = temp ? temp[p] : '';
                    }
                    cellVal = temp;
                  } else {
                    cellVal = row[col.accessor];
                  }

                  return (
                    <td key={colIndex} style={{ padding: '0.9rem 1.5rem', fontSize: '0.88rem', color: 'var(--text-main)' }}>
                      {cellVal}
                    </td>
                  );
                })}
              </tr>
            ))}
            {paginatedData.length === 0 && (
              <tr>
                <td colSpan={columns.length} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                  No matching records found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="datatable-footer" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem 1.5rem 1.5rem 1.5rem',
        fontSize: '0.85rem',
        color: 'var(--text-muted)',
        gap: '1rem',
        flexWrap: 'wrap'
      }}>
        <div>
          Showing {startIndex} to {endIndex} of {totalEntries} entries
          {searchQuery && ` (filtered from ${data.length} total entries)`}
        </div>
        
        <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center' }}>
          <button 
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            style={{
              padding: '0.4rem 0.75rem',
              borderRadius: '6px',
              backgroundColor: 'var(--bg-widget)',
              color: currentPage === 1 ? 'var(--text-muted)' : 'var(--text-main)',
              opacity: currentPage === 1 ? 0.5 : 1,
              cursor: currentPage === 1 ? 'not-allowed' : 'pointer'
            }}
          >
            Previous
          </button>
          
          <span style={{ padding: '0.4rem 0.8rem', fontWeight: '600', color: 'var(--primary)' }}>
            Page {currentPage} of {totalPages}
          </span>

          <button 
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            style={{
              padding: '0.4rem 0.75rem',
              borderRadius: '6px',
              backgroundColor: 'var(--bg-widget)',
              color: currentPage === totalPages ? 'var(--text-muted)' : 'var(--text-main)',
              opacity: currentPage === totalPages ? 0.5 : 1,
              cursor: currentPage === totalPages ? 'not-allowed' : 'pointer'
            }}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
