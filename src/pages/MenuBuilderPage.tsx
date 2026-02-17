import React, { useEffect } from 'react'
import { useProductsStore } from '../stores/useProductsStore'
import { useCategoriesStore } from '../stores/useCategoriesStore'
import MenuBuilderView from '../../components/MenuBuilderView'
import { log } from '../lib/logger'
import { Product } from '../types'

export default function MenuBuilderPage() {
    const { products, fetchProducts } = useProductsStore()
    const { categories, fetchCategories } = useCategoriesStore()

    useEffect(() => {
        fetchProducts()
        fetchCategories()
    }, [fetchProducts, fetchCategories])

    // Transform for component
    const productsForComponent = products.map(p => ({
        ...p,
        category: p.category?.name || '',
    }))

    const categoriesForComponent = categories.map(c => c.name)

    const handleAddProduct = async (product: Product) => {
        try {
            await useProductsStore.getState().addProduct(product)
            log.success('Product added successfully')
        } catch (error) {
            log.error('Failed to add product:', error)
        }
    }

    const handleUpdateProduct = async (product: Product) => {
        try {
            await useProductsStore.getState().updateProduct(product.id, product)
            log.success('Product updated successfully')
        } catch (error) {
            log.error('Failed to update product:', error)
        }
    }

    const handleDeleteProduct = async (id: string) => {
        try {
            await useProductsStore.getState().deleteProduct(id)
            log.success('Product deleted successfully')
        } catch (error) {
            log.error('Failed to delete product:', error)
        }
    }

    const handlePreviewPublic = () => {
        // Navigate to public menu view
        window.open('/public-menu', '_blank')
    }

    return (
        <MenuBuilderView
            products={productsForComponent}
            categories={categoriesForComponent}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            onPreviewPublic={handlePreviewPublic}
        />
    )
}
