import React, { useEffect } from 'react'
import { useCustomersStore } from '../stores/useCustomersStore'
import CustomerListView from '../../components/CustomerListView'

export default function CustomersPage() {
    const { customers, fetchCustomers, addCustomer, updateCustomer } = useCustomersStore()

    useEffect(() => {
        fetchCustomers()
    }, [fetchCustomers])

    const handleAddCustomer = async (customer: any) => {
        await addCustomer(customer)
    }

    const handleUpdateCustomer = async (customer: any) => {
        await updateCustomer(customer.id, customer)
    }

    return (
        <CustomerListView
            customers={customers as any}
            onAddCustomer={handleAddCustomer}
            onUpdateCustomer={handleUpdateCustomer}
        />
    )
}
