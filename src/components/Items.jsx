import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Items = () => {
  const [items, setItems] = useState([]);
  const [newItem, setNewItem] = useState({ name: '', description: '' });
  const [error, setError] = useState(null);

  // Fetch items from the backend
  const fetchItems = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/items');
      setItems(response.data);
    } catch (err) {
      setError('Error fetching items');
      console.error('Error:', err);
    }
  };

  // Create a new item
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:5000/api/items', newItem);
      setItems([...items, response.data]);
      setNewItem({ name: '', description: '' });
    } catch (err) {
      setError('Error creating item');
      console.error('Error:', err);
    }
  };

  // Fetch items when component mounts
  useEffect(() => {
    fetchItems();
  }, []);

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-4">Items</h2>
      
      {/* Form to create new item */}
      <form onSubmit={handleSubmit} className="mb-6">
        <div className="mb-4">
          <input
            type="text"
            placeholder="Item name"
            value={newItem.name}
            onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
            className="border p-2 mr-2"
          />
          <input
            type="text"
            placeholder="Description"
            value={newItem.description}
            onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
            className="border p-2 mr-2"
          />
          <button
            type="submit"
            className="bg-blue-500 text-white px-4 py-2 rounded"
          >
            Add Item
          </button>
        </div>
      </form>

      {/* Display error if any */}
      {error && <div className="text-red-500 mb-4">{error}</div>}

      {/* Display items */}
      <div className="grid gap-4">
        {items.map((item) => (
          <div key={item.id} className="border p-4 rounded">
            <h3 className="font-bold">{item.name}</h3>
            <p>{item.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Items; 