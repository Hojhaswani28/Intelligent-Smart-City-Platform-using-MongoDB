const axios = require('axios');

const testAPI = async () => {
    const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY5OTE1MjI0OTg1MTRlNzJhMzIwZWU5YyIsImlhdCI6MTc3MTE1MTkwMCwiZXhwIjoxNzcxMjM4MzAwfQ.iwj7qNMnYMBiH92UDjjLuYWZrf_wRwZqeZ5C05THlQE';
    try {
        const response = await axios.get('http://localhost:5000/api/commerce/products', {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log('Status:', response.status);
        console.log('Data:', JSON.stringify(response.data, null, 2));
    } catch (error) {
        console.error('Error fetching events:', error.response ? error.response.status : error.message);
        if (error.response) console.log('Error Data:', error.response.data);
    }
};

testAPI();
