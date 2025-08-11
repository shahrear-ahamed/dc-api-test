import axios from "axios";

// Get configuration from environment variables
const BaseUrl = process.env.LookoutURL;
const LOOKOUT_TOKEN = process.env.LookoutToken;

// Create axios configuration
const config = {
	headers: {
		accept: "application/json",
		authorization: `Bearer ${LOOKOUT_TOKEN}`,
		"content-type": "application/json"
	}
};

// Create axios instance with default config
const lookoutAxios = axios.create({
	baseURL: BaseUrl,
	headers: config.headers
});

export const findClient = async (clientName) => {
	const URL = `${BaseUrl}clients?q[full_name]=${encodeURIComponent(
		clientName
	)}&archived_at[eq]=null`;

	try {
		const response = await lookoutAxios.get(URL);
		const clients = response.data?.data;

		if (Array.isArray(clients)) {
			// Extract and return specific fields
			const formattedClients = clients.map((client) => ({
				uuid: client?.uuid,
				full_name: client?.profile?.full_name || client?.primary_contact?.full_name || "Unknown"
			}));

			console.log({
				success: true,
				clients: formattedClients,
				message: clients.length > 0 ? "Clients found" : "No clients found"
			});

			return {
				success: true,
				clients: formattedClients,
				message: clients.length > 0 ? "Clients found" : "No clients found"
			};
		} else {
			return {
				success: true,
				message: "No clients found with that name.",
				clients: []
			};
		}
	} catch (error) {
		console.error("Error fetching client:", error);
		return {
			success: false,
			message: error?.response?.data?.message || error.message || "Unknown error occurred",
			clients: []
		};
	}
};

export const createLookoutNotebook = async ({ clientId, notebookData }) => {
	try {
		const response = await lookoutAxios.post(`/clients/${clientId}/notes`, notebookData);

		return {
			id: response.data.data?.id || response.data.id,
			success: true,
			data: response.data.data || response.data
		};
	} catch (error) {
		console.error("Error creating notebook in Lookout:", error.message);
		throw new Error(`Lookout notebook creation failed: ${error.message}`);
	}
};
